import { meaningfulControl, selectionCenter } from './avatarInputs';

test('only enabled interactive targets count, including nested icons', () => {
  const host = document.createElement('div');
  host.innerHTML = '<button><span>icon</span></button><button disabled>disabled</button><p>text</p>';
  expect(meaningfulControl(host.querySelector('span'))).toBe(host.firstElementChild);
  expect(meaningfulControl(host.children[1])).toBeNull();
  expect(meaningfulControl(host.children[2])).toBeNull();
});

test('selection uses only visible geometry, ignores collapsed and editable selections', () => {
  const main = document.createElement('main');
  main.innerHTML = '<p>readable</p><div contenteditable="true">editable</div>';
  const selection = {
    isCollapsed: false, rangeCount: 1, anchorNode: main.firstElementChild.firstChild,
    toString: jest.fn(() => { throw Error('must not read selected text'); }),
    getRangeAt: () => ({ getBoundingClientRect: () => ({ width: 120, height: 22, left: 20, right: 140, top: 90, bottom: 112 }) }),
  };
  expect(selectionCenter(selection, 100, 200)).toEqual([60, 101]);
  expect(selectionCenter(selection, 100, 80)).toBeNull();
  expect(selectionCenter({ ...selection, isCollapsed: true }, 100, 200)).toBeNull();
  expect(selectionCenter({ ...selection, anchorNode: main.lastElementChild.firstChild }, 100, 200)).toBeNull();
  expect(selection.toString).not.toHaveBeenCalled();
});
