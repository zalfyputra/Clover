import { Controller } from "@hotwired/stimulus"

// Removes a flash toast after 5 seconds or when its close button is clicked.
export default class extends Controller {
  connect() {
    this.timeout = setTimeout(() => this.dismiss(), 5000)
  }

  disconnect() {
    clearTimeout(this.timeout)
  }

  dismiss() {
    this.element.remove()
  }
}
