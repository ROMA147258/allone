/**
 * ESTADO CENTRALIZADO REACTIVO (Front-end Store)
 * Evita acoplamiento desordenado en window.*
 */

class BookingStore {
  constructor() {
    this.state = {
      cancha: "",
      tipo: "",
      fecha: "",
      hora: "",
      precio: 0,
      dni: "",
      nombre: "",
      email: "",
      celular: "",
      isSubmitting: false,
      reservasOcupadas: []
    };
    this.listeners = new Set();
  }

  getState() {
    return { ...this.state };
  }

  setState(partialState) {
    this.state = { ...this.state, ...partialState };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  resetSelection() {
    this.setState({
      hora: "",
      precio: 0
    });
  }
}

window.bookingStore = new BookingStore();

