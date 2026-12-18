/**
 * STORE REACTIVO CENTRALIZADO (ZERO UNCONTROLLED WINDOW SCOPE)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 06
 */

function createStore(initialState = {}) {
  let state = { ...initialState };
  const listeners = new Set();

  return {
    getState() {
      return state;
    },
    setState(updates) {
      state = { ...state, ...updates };
      listeners.forEach((fn) => {
        try {
          fn(state);
        } catch (e) {
          console.error("Error en listener de store:", e);
        }
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

const appStore = createStore({
  talleres: [],
  selectedTaller: null,
  userData: null,
  inscripciones: [],
  isAuthenticated: false,
  user: null,
  activeFilter: "TODOS"
});

if (typeof window !== "undefined") {
  window.appStore = appStore;
}

