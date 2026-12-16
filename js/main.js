"use strict";

document.documentElement.classList.remove("no-js");
document.documentElement.classList.add("js");

const NAME_PATTERN = /^[\p{L}][\p{L}\s'.-]{1,49}$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^05\d{8}$/;

document.addEventListener("DOMContentLoaded", () => {
  setYear();
  setupNav();
  setupDisclosures();
  setupMenuFilter();
  setupFaqSearch();
  setupSpecials();
  setupGallery();
  setupOrderForm();
  setupContactForm();
});

function setYear() {
  const year = document.getElementById("year");
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }
}

function setupNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) {
    return;
  }
  nav.classList.add("is-collapsed");
  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    nav.classList.toggle("is-collapsed", isOpen);
  });
}

function setupDisclosures() {
  document.querySelectorAll(".disclosure-button").forEach((button) => {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    if (!panel) {
      return;
    }
    button.setAttribute("aria-expanded", "false");
    panel.hidden = true;
    button.addEventListener("click", () => {
      const isOpen = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!isOpen));
      panel.hidden = isOpen;
    });
  });
}

function setupMenuFilter() {
  const table = document.getElementById("menu-table");
  if (!table) {
    return;
  }
  const buttons = document.querySelectorAll("[data-filter]");
  const search = document.getElementById("menu-search");
  const count = document.getElementById("menu-count");
  const empty = document.getElementById("menu-empty");
  const rows = Array.from(table.tBodies[0].rows);
  let category = "all";

  function apply() {
    const term = search.value.trim().toLowerCase();
    let shown = 0;
    rows.forEach((row) => {
      const matchesCategory = category === "all" || row.dataset.category === category;
      const matchesText = row.textContent.toLowerCase().includes(term);
      const visible = matchesCategory && matchesText;
      row.hidden = !visible;
      if (visible) {
        shown += 1;
      }
    });
    count.textContent = shown === 1 ? "1 item shown" : `${shown} items shown`;
    empty.hidden = shown !== 0;
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      category = button.dataset.filter;
      buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      apply();
    });
  });
  search.addEventListener("input", apply);
  apply();
}

function setupFaqSearch() {
  const search = document.getElementById("faq-search");
  if (!search) {
    return;
  }
  const items = Array.from(document.querySelectorAll(".faq-item"));
  const groups = Array.from(document.querySelectorAll(".faq-group"));
  const count = document.getElementById("faq-count");
  const empty = document.getElementById("faq-empty");

  search.addEventListener("input", () => {
    const term = search.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((item) => {
      const visible = item.textContent.toLowerCase().includes(term);
      item.hidden = !visible;
      if (visible) {
        shown += 1;
      }
    });
    groups.forEach((group) => {
      group.hidden = !group.querySelector(".faq-item:not([hidden])");
    });
    count.textContent = shown === 1 ? "1 question shown" : `${shown} questions shown`;
    empty.hidden = shown !== 0;
  });
}

function setupSpecials() {
  const table = document.getElementById("specials-table");
  if (!table) {
    return;
  }
  const today = new Date().getDay();
  const row = table.querySelector(`tr[data-day="${today}"]`);
  if (!row) {
    return;
  }
  row.classList.add("is-today");
  const dayCell = row.cells[0];
  const label = document.createElement("span");
  label.textContent = " (today)";
  dayCell.appendChild(label);

  const image = document.getElementById("today-img");
  image.src = row.dataset.img;
  image.alt = row.dataset.alt;
  document.getElementById("today-day").textContent = `Today, ${dayCell.firstChild.textContent}`;
  document.getElementById("today-name").textContent = row.cells[1].textContent;
  document.getElementById("today-desc").textContent = row.cells[2].textContent;
  document.getElementById("today-price").textContent = `SAR ${row.cells[3].textContent}`;
}

function setupGallery() {
  const dialog = document.getElementById("lightbox");
  if (!dialog || typeof dialog.showModal !== "function") {
    return;
  }
  const bigImage = document.getElementById("lightbox-img");
  const caption = document.getElementById("lightbox-caption");
  const closeButton = dialog.querySelector(".lightbox-close");
  let opener = null;

  document.querySelectorAll(".gallery-open").forEach((button) => {
    button.addEventListener("click", () => {
      const thumb = button.querySelector("img");
      bigImage.src = thumb.src;
      bigImage.alt = thumb.alt;
      caption.textContent = button.closest("figure").querySelector("figcaption").textContent;
      opener = button;
      dialog.showModal();
      closeButton.focus();
    });
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    if (opener) {
      opener.focus();
    }
  });
}

function setFieldError(field, message) {
  const error = document.getElementById(`${field.id}-error`);
  if (message) {
    field.setAttribute("aria-invalid", "true");
    error.textContent = message;
  } else {
    field.removeAttribute("aria-invalid");
    error.textContent = "";
  }
}

function checkFields(rules) {
  let firstInvalid = null;
  let problems = 0;
  Object.keys(rules).forEach((id) => {
    const field = document.getElementById(id);
    const message = rules[id](field);
    setFieldError(field, message);
    if (message) {
      problems += 1;
      if (!firstInvalid) {
        firstInvalid = field;
      }
    }
  });
  return { firstInvalid, problems };
}

function watchFields(form, rules) {
  let pressingSubmit = false;
  const submit = form.querySelector("[type='submit']");
  submit.addEventListener("pointerdown", () => {
    pressingSubmit = true;
  });
  document.addEventListener("pointerup", () => {
    setTimeout(() => {
      pressingSubmit = false;
    }, 0);
  });
  form.addEventListener("input", (event) => {
    const field = event.target;
    if (rules[field.id] && field.getAttribute("aria-invalid") === "true") {
      setFieldError(field, rules[field.id](field));
    }
  });
  form.addEventListener("focusout", (event) => {
    const field = event.target;
    if (!pressingSubmit && rules[field.id] && field.type !== "checkbox" && field.value !== "") {
      setFieldError(field, rules[field.id](field));
    }
  });
}

function showStatus(status, kind, message) {
  status.className = `form-status ${kind}`;
  status.textContent = message;
}

function problemMessage(count) {
  return count === 1
    ? "There is 1 problem with the form. It is marked below the field."
    : `There are ${count} problems with the form. Each one is marked below its field.`;
}

function nameRule(field) {
  const value = field.value.trim();
  if (value === "") {
    return "Please enter your full name.";
  }
  if (!NAME_PATTERN.test(value)) {
    return "Use letters and spaces only, from 2 to 50 characters.";
  }
  return "";
}

function emailRule(field) {
  const value = field.value.trim();
  if (value === "") {
    return "Please enter your email address.";
  }
  if (!EMAIL_PATTERN.test(value)) {
    return "Enter an email address like name@example.com.";
  }
  return "";
}

function setupCounter(field, counter, max, extra) {
  const update = () => {
    counter.textContent = `${field.value.length} of ${max} characters${extra}`;
  };
  field.addEventListener("input", update);
  update();
}

function setupOrderForm() {
  const form = document.getElementById("order-form");
  if (!form) {
    return;
  }
  const item = document.getElementById("item");
  const qty = document.getElementById("qty");
  const extra = document.getElementById("extra");
  const total = document.getElementById("order-total");
  const notes = document.getElementById("notes");
  const status = document.getElementById("order-status");

  const rules = {
    item: (field) => (field.value === "" ? "Choose a drink or sweet from the list." : ""),
    qty: (field) => {
      const value = field.value.trim();
      if (value === "") {
        return "Enter how many you would like.";
      }
      const number = Number(value);
      if (!Number.isInteger(number) || number < 1 || number > 20) {
        return "The quantity must be a whole number from 1 to 20.";
      }
      return "";
    },
    name: nameRule,
    phone: (field) => {
      const value = field.value.replace(/\s+/g, "");
      if (value === "") {
        return "Please enter your mobile number.";
      }
      if (!PHONE_PATTERN.test(value)) {
        return "Enter a Saudi mobile number: 10 digits starting with 05, for example 0551234567.";
      }
      return "";
    },
    email: emailRule,
    pickup: (field) => {
      if (field.value === "") {
        return "Choose a pickup time.";
      }
      if (field.value < "07:00" || field.value > "23:00") {
        return "We are open from 07:00 to 23:00. Choose a time in that range.";
      }
      return "";
    },
    notes: (field) => (field.value.length > 200
      ? `Notes can be at most 200 characters. You have ${field.value.length}.`
      : ""),
  };

  function computeTotal() {
    const option = item.options[item.selectedIndex];
    const base = Number(option.dataset.price || 0);
    const size = Number(form.elements.size.value);
    const shot = extra.checked ? Number(extra.value) : 0;
    const amount = Number(qty.value);
    const count = Number.isInteger(amount) && amount >= 1 && amount <= 20 ? amount : 0;
    return base > 0 ? (base + size + shot) * count : 0;
  }

  function updateTotal() {
    total.textContent = `SAR ${computeTotal()}`;
  }

  form.addEventListener("input", updateTotal);
  form.addEventListener("change", updateTotal);
  setupCounter(notes, document.getElementById("notes-count"), 200, "");
  watchFields(form, rules);
  updateTotal();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { firstInvalid, problems } = checkFields(rules);
    if (firstInvalid) {
      showStatus(status, "error", problemMessage(problems));
      firstInvalid.focus();
      return;
    }
    const itemName = item.options[item.selectedIndex].textContent.replace(/\s*\(SAR.*\)$/, "");
    const message = `Thank you, ${document.getElementById("name").value.trim()}. `
      + `Your order of ${qty.value} x ${itemName} is booked for pickup at `
      + `${document.getElementById("pickup").value}. Total to pay: SAR ${computeTotal()}.`;
    form.reset();
    updateTotal();
    notes.dispatchEvent(new Event("input"));
    showStatus(status, "success", message);
    status.setAttribute("tabindex", "-1");
    status.focus();
  });
}

function setupContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) {
    return;
  }
  const message = document.getElementById("c-message");
  const status = document.getElementById("contact-status");

  const rules = {
    "c-name": nameRule,
    "c-email": emailRule,
    "c-subject": (field) => (field.value === "" ? "Choose what your message is about." : ""),
    "c-message": (field) => {
      const length = field.value.trim().length;
      if (length === 0) {
        return "Please write your message.";
      }
      if (length < 20) {
        return `Your message is too short: ${length} of at least 20 characters.`;
      }
      if (length > 500) {
        return `Your message is too long: ${length} characters, the limit is 500.`;
      }
      return "";
    },
    "c-consent": (field) => (field.checked ? "" : "Tick this box so that we can reply to you by email."),
  };

  setupCounter(message, document.getElementById("c-message-count"), 500, " (at least 20)");
  watchFields(form, rules);
  form.addEventListener("change", (event) => {
    if (event.target.id === "c-consent") {
      setFieldError(event.target, rules["c-consent"](event.target));
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { firstInvalid, problems } = checkFields(rules);
    if (firstInvalid) {
      showStatus(status, "error", problemMessage(problems));
      firstInvalid.focus();
      return;
    }
    const name = document.getElementById("c-name").value.trim();
    form.reset();
    message.dispatchEvent(new Event("input"));
    showStatus(status, "success", `Thank you, ${name}. Your message has been sent and we will reply within one working day.`);
    status.setAttribute("tabindex", "-1");
    status.focus();
  });
}
