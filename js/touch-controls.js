/* Shared on-screen input for both Asteroid games. */
(function (root) {
    "use strict";
    function bindTouchControls(container) {
        const buttons = [...container.querySelectorAll("button[data-input]")];
        const pointers = new Map();
        function refresh(button) {
            button.classList.toggle("held", [...pointers.values()].includes(button));
        }
        function release(id) {
            const button = pointers.get(id);
            if (!button) return;
            pointers.delete(id);
            refresh(button);
            if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
        }
        function clear() {
            for (const id of [...pointers.keys()]) release(id);
        }
        for (const button of buttons) {
            button.addEventListener("pointerdown", event => {
                if (button.disabled || event.button !== 0) return;
                event.preventDefault(); // Keep canvas focus; suppress synthetic clicks.
                release(event.pointerId);
                button.setPointerCapture(event.pointerId);
                pointers.set(event.pointerId, button);
                refresh(button);
            });
            for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
                button.addEventListener(type, event => {
                    if (pointers.get(event.pointerId) === button) release(event.pointerId);
                });
            }
            button.addEventListener("contextmenu", event => event.preventDefault());
        }
        return {
            clear,
            has(action) {
                return [...pointers.values()].some(button => button.dataset.input.split(" ").includes(action));
            },
            setEnabled(enabled) {
                if (!enabled) clear();
                for (const button of buttons) button.disabled = !enabled;
            }
        };
    }
    if (typeof module !== "undefined" && module.exports) module.exports = { bindTouchControls };
    else root.bindTouchControls = bindTouchControls;
})(typeof window === "undefined" ? globalThis : window);
