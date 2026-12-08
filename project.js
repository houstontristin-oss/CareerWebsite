const snippets = {
  movement: {
    filename: "player_movement.gd",
    code: "# Add the relevant excerpt from your Player.gd here.\n# We'll document horizontal movement, acceleration,\n# and state transitions using your actual code.",
    note: "Movement system — we'll document how horizontal movement, acceleration, and state transitions are handled."
  },
  jump: {
    filename: "player_jump.gd",
    code: "# Add your jump / coyote-time / input-buffering code here.\n# We'll explain the timing windows and why they\n# make platforming feel more responsive.",
    note: "Jump responsiveness — we'll show your actual jump buffering, coyote-time, and jump-cut implementation."
  },
  animation: {
    filename: "player_animation.gd",
    code: "# Add your animation state selection code here.\n# We'll show how player input and movement\n# select the appropriate animation.",
    note: "Animation state management — we'll explain how idle, walk, run, and pivot states stay in sync with movement."
  }
};
const tabs = document.querySelectorAll(".code-tab");
const code = document.getElementById("code-content");
const filename = document.getElementById("code-filename");
const note = document.getElementById("code-note");
tabs.forEach((tab) => tab.addEventListener("click", () => {
  tabs.forEach((item) => { item.classList.remove("active"); item.setAttribute("aria-selected", "false"); });
  tab.classList.add("active"); tab.setAttribute("aria-selected", "true");
  const snippet = snippets[tab.dataset.code];
  filename.textContent = snippet.filename; code.textContent = snippet.code; note.textContent = snippet.note;
}));
document.querySelector(".copy-code").addEventListener("click", async (event) => {
  try { await navigator.clipboard.writeText(code.textContent); event.currentTarget.textContent = "COPIED"; }
  catch { event.currentTarget.textContent = "SELECT CODE"; }
  window.setTimeout(() => { event.currentTarget.textContent = "COPY"; }, 1600);
});
