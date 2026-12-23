// Order modal: switch between "new proposal" and "consultation".
// Shows the proposal-type choices only for a new proposal.
document.querySelectorAll(".modal").forEach(function (modal) {
  var buttons = modal.querySelectorAll(".js-order-mode, .js-general-order-mode");
  if (!buttons.length) return;
  var choices = modal.querySelector("#proposalTypeChoices, #generalProposalTypeChoices");

  function select(index) {
    buttons.forEach(function (btn, i) {
      btn.classList.toggle("active", i === index);
      btn.setAttribute("aria-pressed", i === index ? "true" : "false");
    });
    if (choices) choices.classList.toggle("d-none", index !== 0);
  }

  buttons.forEach(function (btn, i) {
    btn.addEventListener("click", function () { select(i); });
  });

  modal.addEventListener("show.bs.modal", function (event) {
    var trigger = event.relatedTarget;
    var type = trigger ? trigger.getAttribute("data-proposal-type") : null;
    select(type === "consultation" ? 1 : 0);
  });
});
