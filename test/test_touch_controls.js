const test = require('node:test');
const assert = require('node:assert/strict');
const { bindTouchControls } = require('../web/js/touch-controls.js');

// Minimal DOM substitute for pointer input state; actual layout is tested in a browser.
function makeButton(input) {
    const handlers = new Map(), captures = new Set(), classes = new Set();
    return {
        dataset: { input }, disabled: false, classes,
        classList: { toggle(name, active) { if (active) classes.add(name); else classes.delete(name); } },
        addEventListener(type, handler) { handlers.set(type, handler); },
        setPointerCapture(id) { captures.add(id); },
        hasPointerCapture(id) { return captures.has(id); },
        releasePointerCapture(id) { captures.delete(id); },
        event(type, pointerId, button = 0) {
            handlers.get(type)({ pointerId, button, preventDefault() {} });
        }
    };
}
function setup() {
    const up = makeButton('up'), diagonal = makeButton('down left'), fire = makeButton('fire');
    const controls = bindTouchControls({ querySelectorAll: () => [up, diagonal, fire] });
    return { up, diagonal, fire, controls };
}
test('movement and firing have independent pointer state', () => {
    const { up, fire, controls } = setup();
    up.event('pointerdown', 1); fire.event('pointerdown', 2);
    assert.equal(controls.has('up'), true); assert.equal(controls.has('fire'), true);
    up.event('pointerup', 1);
    assert.equal(controls.has('up'), false); assert.equal(controls.has('fire'), true);
    fire.event('pointerup', 2); assert.equal(controls.has('fire'), false);
});
test('diagonal input activates both axes', () => {
    const { diagonal, controls } = setup(); diagonal.event('pointerdown', 1);
    assert.equal(controls.has('down'), true); assert.equal(controls.has('left'), true);
    assert.equal(controls.has('up'), false);
});
test('cancel and lost capture release inputs and visual feedback', () => {
    const { up, fire, controls } = setup();
    up.event('pointerdown', 1); fire.event('pointerdown', 2);
    up.event('pointercancel', 1); fire.event('lostpointercapture', 2);
    assert.equal(controls.has('up'), false); assert.equal(controls.has('fire'), false);
    assert.equal(up.classes.has('held'), false); assert.equal(fire.classes.has('held'), false);
});
test('multiple fingers on the same button do not release each other', () => {
    const { fire, controls } = setup();
    fire.event('pointerdown', 1); fire.event('pointerdown', 2); fire.event('pointerup', 1);
    assert.equal(controls.has('fire'), true); assert.equal(fire.classes.has('held'), true);
    fire.event('pointerup', 2); assert.equal(controls.has('fire'), false);
});
test('clearing controls removes all held inputs and pointer captures', () => {
    const { up, fire, controls } = setup();
    up.event('pointerdown', 1); fire.event('pointerdown', 2); controls.clear();
    assert.equal(controls.has('up'), false); assert.equal(controls.has('fire'), false);
    assert.equal(up.hasPointerCapture(1), false); assert.equal(fire.hasPointerCapture(2), false);
});
test('disabled buttons and non-primary mouse buttons cannot activate inputs', () => {
    const { up, controls } = setup(); up.event('pointerdown', 1);
    controls.setEnabled(false); up.event('pointerdown', 2);
    assert.equal(controls.has('up'), false); assert.equal(up.disabled, true);
    controls.setEnabled(true); up.event('pointerdown', 3, 2);
    assert.equal(controls.has('up'), false); up.event('pointerdown', 4);
    assert.equal(controls.has('up'), true);
});
