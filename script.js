/* ==========================================================
   DON PURE Still Water - shared script
   Every page loads this file. Each function is explained in
   the comment directly above it.
   ========================================================== */

/* cart: the order on the Services page. One entry per product, keyed by
   "category|size", holding its price and the quantity chosen (starts at 0). */
var cart = {};

/* CATEGORY_NAMES: readable names for the three product categories. */
var CATEGORY_NAMES = { refill: "Refill water", bottled: "Bottled water", bulk: "Bulk packages" };

/* WHATSAPP_NUMBER: the one number every order and enquiry is sent to. */
var WHATSAPP_NUMBER = "27720862478";

/* formatMoney(amount)
   Turns a number into Rand text with two decimals, e.g. 5.5 -> "R5.50". */
function formatMoney(amount) {
  return "R" + amount.toFixed(2);
}

/* productKey(category, size)
   Builds the cart key for a product, e.g. ("refill", "5L") -> "refill|5L". */
function productKey(category, size) {
  return category + "|" + size;
}

/* val(id)
   Returns the trimmed value of the form field with this id, or "" if the field
   is not on the page. This stops the script from crashing on pages without it. */
function val(id) {
  var el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

/* initMenu()
   Shows or hides the navigation links on small screens when the menu button is tapped. */
function initMenu() {
  var button = document.querySelector(".menu-toggle");
  var links = document.querySelector(".nav__links");
  if (!button || !links) return;
  button.addEventListener("click", function () {
    var isOpen = links.classList.toggle("open");
    button.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });
}

/* highlightCurrentPage()
   Underlines the menu link for the page being viewed, using the file name in the address bar. */
function highlightCurrentPage() {
  var page = window.location.pathname.split("/").pop() || "home.html";
  document.querySelectorAll(".nav__links a").forEach(function (link) {
    var target = link.getAttribute("href").split("#")[0];
    link.classList.toggle("active", target === page);
  });
}

/* initProductSteppers()
   Services page only. Reads each product card's data-cat, data-size and data-price,
   stores the product in cart with quantity 0, and connects its − and + buttons to changeQty(). */
function initProductSteppers() {
  document.querySelectorAll(".stepper").forEach(function (box) {
    var key = productKey(box.dataset.cat, box.dataset.size);
    cart[key] = {
      cat: box.dataset.cat,
      size: box.dataset.size,
      price: parseFloat(box.dataset.price),
      qty: 0
    };
    box.querySelector(".step-minus").addEventListener("click", function () { changeQty(key, -1); });
    box.querySelector(".step-plus").addEventListener("click", function () { changeQty(key, 1); });
  });
}

/* changeQty(key, change)
   Adds one (change = 1) or removes one (change = -1) of a product.
   The quantity never goes below 0. Then the order is refreshed with renderOrder(). */
function changeQty(key, change) {
  var item = cart[key];
  if (!item) return;
  item.qty = Math.max(0, item.qty + change);
  renderOrder();
}

/* chosenItems()
   Returns only the products whose quantity is above zero. */
function chosenItems() {
  return Object.keys(cart)
    .map(function (key) { return cart[key]; })
    .filter(function (item) { return item.qty > 0; });
}

/* orderTotal()
   Adds up price × quantity for every product in the order. */
function orderTotal() {
  return chosenItems().reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
}

/* describeOrder()
   Writes one short sentence about the order, for example
   "You are ordering 2 × Refill water 5L for collection in Praaktiseer."
   Returns "" when nothing has been chosen. */
function describeOrder() {
  var parts = chosenItems().map(function (item) {
    return item.qty + " × " + CATEGORY_NAMES[item.cat] + " " + item.size;
  });
  if (!parts.length) return "";
  return "You are ordering " + parts.join(", ") + " for collection in Praaktiseer.";
}

/* renderOrder()
   Refreshes the parts of the Services page that show the order: each card's number,
   the one-sentence description and the total. Runs after every change. */
function renderOrder() {
  document.querySelectorAll(".stepper").forEach(function (box) {
    var item = cart[productKey(box.dataset.cat, box.dataset.size)];
    box.querySelector(".step-qty").textContent = item.qty;
  });
  var text = describeOrder();
  var orderText = document.getElementById("orderText");
  var emptyMsg = document.getElementById("emptyMsg");
  var subtotal = document.getElementById("subtotal");
  if (orderText) orderText.textContent = text;
  if (emptyMsg) emptyMsg.style.display = text ? "none" : "block";
  if (subtotal) subtotal.textContent = formatMoney(orderTotal());
}

/* initFilters()
   Makes the category buttons (All products, Refill water, ...) show only that product group. */
function initFilters() {
  document.querySelectorAll(".pill").forEach(function (pill) {
    pill.addEventListener("click", function () {
      document.querySelectorAll(".pill").forEach(function (p) { p.classList.remove("active"); });
      pill.classList.add("active");
      var filter = pill.dataset.filter;
      document.querySelectorAll(".group").forEach(function (group) {
        group.style.display = (filter === "all" || group.dataset.group === filter) ? "block" : "none";
      });
    });
  });
}

/* buildOrderMessage()
   Writes the WhatsApp order text: customer details, each product with its line price,
   the total, and the collection date, time and any instructions. */
function buildOrderMessage() {
  var lines = ["New order request - DON PURE", "", "Name: " + val("name"), "Contact: " + val("phone")];
  if (val("email")) lines.push("Email: " + val("email"));
  lines.push("Order type: " + val("otype"), "", "Products:");
  chosenItems().forEach(function (item) {
    lines.push("- " + item.qty + " x " + CATEGORY_NAMES[item.cat] + " " + item.size +
      " (" + formatMoney(item.price * item.qty) + ")");
  });
  lines.push("", "Estimated total: " + formatMoney(orderTotal()), "Collection: Don Pure Water, Stand No. 672, Praktiseer, Burgersfort, 1150");
  if (val("cdate")) lines.push("Preferred date: " + val("cdate"));
  if (val("ctime")) lines.push("Preferred time: " + val("ctime"));
  if (val("notes")) lines.push("Instructions: " + val("notes"));
  return lines.join("\n");
}

/* sendOrderRequest()
   Checks that the order has products, a name and a contact number, then opens WhatsApp
   with the order filled in. Nothing is sent until the customer taps send in WhatsApp. */
function sendOrderRequest() {
  if (!chosenItems().length) { alert("Please add at least one product using the + button."); return; }
  if (!val("name") || !val("phone")) { alert("Please enter your name and contact number."); return; }
  window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(buildOrderMessage()),
    "_blank", "noopener");
}

/* initServicesPage()
   Starts everything the Services page needs: product steppers, category filters,
   the first summary, and the order send button. */
function initServicesPage() {
  initProductSteppers();
  initFilters();
  renderOrder();
  var send = document.getElementById("sendBtn");
  if (send) send.addEventListener("click", sendOrderRequest);
}

/* readEnquiry()
   Collects the contact-page form into one object: name, email, phone, subject and message. */
function readEnquiry() {
  return {
    name: val("fname"),
    email: val("femail"),
    phone: val("fphone"),
    subject: val("fsubject"),
    message: val("fmsg")
  };
}

/* buildEnquiryText(e)
   Turns the enquiry object into the text sent by WhatsApp or email. */
function buildEnquiryText(e) {
  var lines = ["Enquiry - DON PURE", "", "Name: " + e.name];
  if (e.email) lines.push("Email: " + e.email);
  if (e.phone) lines.push("Phone: " + e.phone);
  if (e.subject) lines.push("Subject: " + e.subject);
  lines.push("", e.message);
  return lines.join("\n");
}

/* isEnquiryValid(e)
   Returns true only when the name and message are filled in. Otherwise shows a warning. */
function isEnquiryValid(e) {
  if (!e.name || !e.message) { alert("Please enter your name and a message."); return false; }
  return true;
}

/* sendEnquiryWhatsApp()
   Opens WhatsApp to the business number, with the enquiry text filled in. */
function sendEnquiryWhatsApp() {
  var e = readEnquiry();
  if (!isEnquiryValid(e)) return;
  window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(buildEnquiryText(e)),
    "_blank", "noopener");
}

/* sendEnquiryEmail()
   Opens the customer's email app addressed to DON PURE, with subject and message filled in. */
function sendEnquiryEmail() {
  var e = readEnquiry();
  if (!isEnquiryValid(e)) return;
  var subject = e.subject || "Enquiry from " + e.name;
  window.location.href = "mailto:sammashigo77@gmail.com?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(buildEnquiryText(e));
}

/* initContactPage()
   Connects the two send buttons on the contact page to their functions. */
function initContactPage() {
  var wa = document.getElementById("sendWa");
  var mail = document.getElementById("sendMail");
  if (wa) wa.addEventListener("click", sendEnquiryWhatsApp);
  if (mail) mail.addEventListener("click", sendEnquiryEmail);
}

/* Start-up: runs once the page has loaded. Each part only runs if its elements exist. */
document.addEventListener("DOMContentLoaded", function () {
  initMenu();
  highlightCurrentPage();
  if (document.querySelector(".stepper")) initServicesPage();
  if (document.getElementById("sendWa")) initContactPage();
});