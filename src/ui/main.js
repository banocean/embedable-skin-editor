import { css, html, unsafeCSS, LitElement } from "lit";
import Editor from "../editor/main.js";
import PersistenceManager from "../persistence.js";
import Modal from "./misc/modal.js";

import setupKeybinds from "./keybinds.js";
import NCRSUIDesktopLayout from "./layouts/desktop.js";

import imgGridDark from "../../assets/images/grid-editor-dark.png";
import imgGridGray from "../../assets/images/grid-editor-gray.png";
import imgGridLight from "../../assets/images/grid-editor-light.png";
import { isIOS } from "../helpers.js";

const DESKTOP_MIN_WIDTH = 670;

class UI extends LitElement {
  static styles = css`
    :host {
      width: 100%;
      height: 100%;
    }

    :host(.fullscreen) {
      --toggle-fullscreen: none;
      --toggle-minimize: block;
    }

    :host(.fullscreen-browser) {
      --mobile-header-padding: 1.5rem;
    }

    :host(.minimized) {
      --toggle-fullscreen: block;
      --toggle-minimize: none;
    }

    :host(.editor-dark) {
      --editor-bg: url(${unsafeCSS(imgGridDark)});
      --editor-icon-color: #ffffff66;
      --toggle-dark: block;
      --toggle-gray: none;
      --toggle-light: none;
    }

    :host(.editor-gray) {
      --editor-bg: url(${unsafeCSS(imgGridGray)});
      --editor-icon-color: #ffffff66;
      --toggle-dark: none;
      --toggle-gray: block;
      --toggle-light: none;
    }

    :host(.editor-light) {
      --editor-bg: url(${unsafeCSS(imgGridLight)});
      --editor-icon-color: #00000088;
      --toggle-dark: none;
      --toggle-gray: none;
      --toggle-light: block;
    }

    :host(.hide-controls) {
      --controls-fullscreen: none;
    }

    #main {
      display: flex;
      width: 100%;
      height: 100%;
      position: relative;
    }
    
    #export-form {
      z-index: 100;
    }
  `;

  static properties = {
    src: {type: String},
    _warning: {type: String, state: true},
  }

  static desktopLayoutMinWidth = DESKTOP_MIN_WIDTH;

  constructor() {
    super();

    this.persistence = new PersistenceManager("ncrs-ui");
    this.editor = new Editor();

    this.exportModal = this._setupModal("export-form");

    this.layout = new NCRSUIDesktopLayout(this);

    this.classList.add("minimized");

    this._setupResizeObserver();
    this._setEditorTheme();
    this._pwaCheck();
    this._iosCheck();
    this._setupEvents();

    this.classList.replace("minimized", "fullscreen");
  }
  disableKeybinds = false;
  _browserFullScreen = false;

  firstUpdated() {
    setupKeybinds(this, this.editor);
  }

  render() {
    return html`
      <div id="main">
        ${this.layout}
      </div>
      <slot name="footer"></slot>
    `;
  }

  toggleFullscreen() {
    if (this.classList.contains("minimized")) {
      this.classList.replace("minimized", "fullscreen");

      if (!isIOS && this._getValidLayout() === "mobile") {
        this.requestFullscreen().then(() => {
          this._browserFullScreen = true;
          this.classList.add("fullscreen-browser");
        });
      }

    } else if (this.classList.contains("fullscreen")) {
      if (this._browserFullScreen) {
        document.exitFullscreen();      
      } else {
        this.classList.replace("fullscreen", "minimized");
      }
    }
  }

  toggleEditorBackground() {
    if (this.classList.contains("editor-gray")) {
      this.classList.replace("editor-gray", "editor-light");
      this.persistence.set("theme", "light");
    } else if (this.classList.contains("editor-light")) {
      this.classList.replace("editor-light", "editor-dark");
      this.persistence.set("theme", "dark");
    } else {
      this.classList.remove("editor-dark", "editor-light");
      this.classList.add("editor-gray");
      this.persistence.set("theme", "gray");
    }
  }

  displayWarningPopup(message) {
    this.layout.displayWarningPopup(message);
  }

  _getValidLayout() {
    if (this.clientWidth >= DESKTOP_MIN_WIDTH) {
      return "desktop";
    } else {
      return "mobile";
    }
  }

  _getLayout(id) {
    return new NCRSUIDesktopLayout(this);
  }

  _setupModal(name) {
    const modal = new Modal();
    modal.part = name;
    modal.id = name;
    
    const slot = document.createElement("slot");
    slot.name = name;

    modal.appendChild(slot);

    return modal
  }

  _setEditorTheme() {
    if (
      !this.classList.contains("editor-dark") ||
      !this.classList.contains("editor-gray") ||
      !this.classList.contains("editor-light")
    ) {
      const theme = this.persistence.get("theme", "dark");
      this.classList.add(`editor-${theme}`);
    }
  }

  _setupResizeObserver() {
    const resizeObserver = new ResizeObserver(() => {
      const validLayout = this._getValidLayout();

      if (this.layout.id === validLayout) return;

      this.editor.mobile = (validLayout === "mobile");

      delete this.layout;
      this.layout = this._getLayout(validLayout);

      this.requestUpdate();
    });

    resizeObserver.observe(this);
  }

  _pwaCheck() {
    if (window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) {
      this.classList.add("fullscreen", "hide-controls");
    }
  }

  _iosCheck() {
    if (isIOS) {
      this.classList.add("platform-ios")
    }
  }

  _setupEvents() {
    this.exportModal.addEventListener("show", () => {
      this.disableKeybinds = true;
    });

    this.exportModal.addEventListener("hide", () => {
      this.disableKeybinds = false;
    });

    this.editor.addEventListener("tool-warning", event => {
      this.displayWarningPopup(event.detail.message);
    })
  }
}

customElements.define("ncrs-ui", UI);

export default UI;
