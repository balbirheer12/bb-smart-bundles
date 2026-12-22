if (!customElements.get("bb-bundle-selector")) {
  class BBBundleSelector extends HTMLElement {
    connectedCallback() {
      if (this.initialized) return;
      this.initialized = true;
      this.busy = false;
      this.addEventListener("change", () => this.sync());
      this.querySelector("[data-bb-add]")?.addEventListener("click", () => this.add());
      this.sync();
    }
    current() { return this.querySelector('input[type="radio"]:checked')?.closest("[data-bundle-offer]"); }
    sync() {
      const current = this.current();
      this.querySelectorAll("[data-bundle-offer]").forEach(offer => {
        offer.querySelector("[data-bb-options]").hidden = offer !== current;
        const option = offer.querySelector("select")?.selectedOptions[0];
        if (!option) return;
        offer.querySelector("[data-bb-price]").textContent = option.dataset.price;
        const compare = offer.querySelector("[data-bb-compare]");
        compare.textContent = option.dataset.compare;
        compare.hidden = !option.dataset.compare;
        const save = offer.querySelector("[data-bb-saving]");
        save.textContent = "Save " + option.dataset.save;
        save.hidden = !option.dataset.save;
      });
      const option = current?.querySelector("select")?.selectedOptions[0];
      this.querySelector("[data-bb-add]").disabled = this.busy || !option || option.disabled;
    }
    async add() {
      if (this.busy) return;
      const offer = this.current();
      const variant = offer?.querySelector("select")?.selectedOptions[0];
      if (!variant || variant.disabled) return;
      const error = this.querySelector("[data-bb-error]");
      error.hidden = true;
      this.busy = true;
      this.sync();
      try {
        const item = {id: Number(variant.value), quantity: 1};
        const engraving = offer.querySelector("[data-bb-engraving]")?.value.trim();
        if (engraving) item.properties = {"Engraving name": engraving};
        const root = window.Shopify?.routes?.root || "/";
        const response = await fetch(root + "cart/add.js", {method: "POST", headers: {"Content-Type": "application/json", "Accept":"application/json"}, body: JSON.stringify({items:[item]})});
        const result = await response.json();
        if (!response.ok) throw new Error(result.description || "Unable to add bundle.");
        window.location.assign(root + "cart");
      } catch (e) {
        error.textContent = e.message || "Could not add bundle. Please try again.";
        error.hidden = false;
      } finally {
        this.busy = false;
        this.sync();
      }
    }
  }
  customElements.define("bb-bundle-selector", BBBundleSelector);
}
