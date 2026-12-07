import { describe, expect, it, vi } from 'vitest'
import {
  computeNextSearchIndex,
  computeSearchScrollTop,
  scrollSearchOptionIntoView,
} from '@/lib/search-command-utils'

describe('computeNextSearchIndex', () => {
  it('navigates down and up within result bounds', () => {
    expect(computeNextSearchIndex(0, 10, 'ArrowDown')).toBe(1)
    expect(computeNextSearchIndex(9, 10, 'ArrowDown')).toBe(9)
    expect(computeNextSearchIndex(5, 10, 'ArrowUp')).toBe(4)
    expect(computeNextSearchIndex(0, 10, 'ArrowUp')).toBe(0)
  })

  it('supports PageDown and PageUp jumps', () => {
    expect(computeNextSearchIndex(1, 12, 'PageDown')).toBe(6)
    expect(computeNextSearchIndex(9, 12, 'PageDown')).toBe(11)
    expect(computeNextSearchIndex(8, 12, 'PageUp')).toBe(3)
    expect(computeNextSearchIndex(2, 12, 'PageUp')).toBe(0)
  })

  it('only intercepts Home and End when allowed outside the text input', () => {
    expect(computeNextSearchIndex(4, 10, 'Home', false)).toBeNull()
    expect(computeNextSearchIndex(4, 10, 'End', false)).toBeNull()
    expect(computeNextSearchIndex(4, 10, 'Home', true)).toBe(0)
    expect(computeNextSearchIndex(4, 10, 'End', true)).toBe(9)
  })

  it('handles empty lists and unrelated keys safely', () => {
    expect(computeNextSearchIndex(0, 0, 'ArrowDown')).toBe(-1)
    expect(computeNextSearchIndex(0, 0, 'ArrowUp')).toBe(-1)
    expect(computeNextSearchIndex(2, 10, 'a')).toBeNull()
    expect(computeNextSearchIndex(8, 3, 'ArrowUp')).toBe(1)
  })
})

describe('computeSearchScrollTop', () => {
  it('returns null when list fits inside viewport', () => {
    expect(
      computeSearchScrollTop({
        scrollTop: 0,
        clientHeight: 320,
        scrollHeight: 280,
        itemTop: 100,
        itemBottom: 150,
        index: 2,
        totalCount: 5,
        paddingTop: 6,
        paddingBottom: 6,
      }),
    ).toBeNull()
  })

  it('scrolls down when navigating below the visible fold', () => {
    expect(
      computeSearchScrollTop({
        scrollTop: 0,
        clientHeight: 320,
        scrollHeight: 900,
        itemTop: 310,
        itemBottom: 364,
        index: 6,
        totalCount: 18,
        paddingTop: 6,
        paddingBottom: 6,
      }),
    ).toBe(50)
  })

  it('scrolls to bottom on the final item', () => {
    expect(
      computeSearchScrollTop({
        scrollTop: 400,
        clientHeight: 320,
        scrollHeight: 900,
        itemTop: 840,
        itemBottom: 894,
        index: 17,
        totalCount: 18,
        paddingTop: 6,
        paddingBottom: 6,
      }),
    ).toBe(580)
  })

  it('scrolls up to reveal item and its group header when entering top of a group', () => {
    expect(
      computeSearchScrollTop({
        scrollTop: 260,
        clientHeight: 320,
        scrollHeight: 900,
        itemTop: 240,
        itemBottom: 294,
        groupHeaderTop: 214,
        index: 4,
        totalCount: 18,
        paddingTop: 6,
        paddingBottom: 6,
      }),
    ).toBe(208)
  })

  it('scrolls back to 0 on the first item so top group header is visible', () => {
    expect(
      computeSearchScrollTop({
        scrollTop: 28,
        clientHeight: 320,
        scrollHeight: 900,
        itemTop: 32,
        itemBottom: 86,
        index: 0,
        totalCount: 18,
        paddingTop: 6,
        paddingBottom: 6,
      }),
    ).toBe(0)
  })

  it('leaves scrollTop unchanged when item is already comfortably visible', () => {
    expect(
      computeSearchScrollTop({
        scrollTop: 100,
        clientHeight: 320,
        scrollHeight: 900,
        itemTop: 180,
        itemBottom: 234,
        index: 4,
        totalCount: 18,
        paddingTop: 6,
        paddingBottom: 6,
      }),
    ).toBeNull()
  })
})

describe('scrollSearchOptionIntoView', () => {
  it('updates container.scrollTop based on element rects and group header', () => {
    const prevHeader = {
      getAttribute: () => null,
      getBoundingClientRect: () => ({ top: 84, bottom: 108, height: 24 }),
    }
    const optionEl = {
      previousElementSibling: prevHeader,
      getBoundingClientRect: () => ({ top: 410, bottom: 464, height: 54 }),
      scrollIntoView: vi.fn(),
    } as unknown as HTMLElement

    const container = {
      scrollTop: 0,
      clientHeight: 320,
      scrollHeight: 900,
      clientTop: 0,
      getBoundingClientRect: () => ({ top: 100, bottom: 420, height: 320 }),
    } as unknown as HTMLElement

    const originalWindow = globalThis.window
    vi.stubGlobal('window', {
      getComputedStyle: () => ({ paddingTop: '6px', paddingBottom: '6px' }),
    })

    try {
      scrollSearchOptionIntoView(container, optionEl, 6, 18)
      expect(container.scrollTop).toBe(50)
    } finally {
      vi.stubGlobal('window', originalWindow)
    }
  })

  it('falls back to scrollIntoView when layout boxes are zero-sized', () => {
    const scrollIntoView = vi.fn()
    const optionEl = {
      getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0 }),
      scrollIntoView,
    } as unknown as HTMLElement

    const container = {
      scrollTop: 0,
      clientHeight: 0,
      scrollHeight: 0,
      clientTop: 0,
      getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0 }),
    } as unknown as HTMLElement

    scrollSearchOptionIntoView(container, optionEl, 3, 10)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })
})
