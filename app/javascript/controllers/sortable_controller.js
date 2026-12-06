import { Controller } from "@hotwired/stimulus"
import Sortable from "sortablejs"

// Drag tasks between sprint lists. Each li carries its own data-move-url.
export default class extends Controller {
  static values = { sprintId: Number }

  connect() {
    this.sortable = new Sortable(this.element, {
      group: "tasks",
      animation: 150,
      // Keep the task's form fields usable: dragging starts only outside them.
      filter: "input, textarea, select, button",
      preventOnFilter: false,
      onEnd: (evt) => this.move(evt)
    })
  }

  disconnect() {
    this.sortable.destroy()
  }

  async move(evt) {
    // Reordering within a sprint is not persisted.
    if (evt.from === evt.to) return

    const sprintId = this.application.getControllerForElementAndIdentifier(evt.to, "sortable").sprintIdValue
    const response = await fetch(evt.item.dataset.moveUrl, {
      method: "PATCH",
      headers: {
        "X-CSRF-Token": document.querySelector("meta[name='csrf-token']")?.content,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ sprint_id: sprintId })
    }).catch(() => null)

    if (!response?.ok) evt.from.insertBefore(evt.item, evt.from.children[evt.oldIndex] ?? null)
  }
}
