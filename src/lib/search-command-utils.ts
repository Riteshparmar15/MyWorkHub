export type SearchScrollParams = {
  scrollTop: number
  clientHeight: number
  scrollHeight: number
  itemTop: number
  itemBottom: number
  groupHeaderTop?: number | null
  index: number
  totalCount: number
  paddingTop?: number
  paddingBottom?: number
}

const DEFAULT_PAGE_STEP = 5

/**
 * Compute the next clamped option index for keyboard navigation inside a search listbox.
 * Returns null if the key is not a supported list navigation key.
 */
export function computeNextSearchIndex(
  currentIndex: number,
  totalCount: number,
  key: string,
  allowHomeEnd = false,
  pageStep = DEFAULT_PAGE_STEP,
): number | null {
  if (key === 'ArrowDown') {
    return totalCount <= 0 ? -1 : Math.min(Math.max(currentIndex, -1) + 1, totalCount - 1)
  }
  if (key === 'ArrowUp') {
    if (totalCount <= 0) return -1
    const base = Math.min(Math.max(currentIndex, 0), totalCount - 1)
    return Math.max(base - 1, 0)
  }
  if (key === 'PageDown') {
    if (totalCount <= 0) return -1
    const base = Math.min(Math.max(currentIndex, 0), totalCount - 1)
    return Math.min(base + pageStep, totalCount - 1)
  }
  if (key === 'PageUp') {
    if (totalCount <= 0) return -1
    const base = Math.min(Math.max(currentIndex, 0), totalCount - 1)
    return Math.max(base - pageStep, 0)
  }
  if (allowHomeEnd && key === 'Home') {
    return totalCount <= 0 ? -1 : 0
  }
  if (allowHomeEnd && key === 'End') {
    return totalCount <= 0 ? -1 : totalCount - 1
  }
  return null
}

/**
 * Compute the target scrollTop to keep the active option (and its group header when
 * scrolling up to the first item in a group) cleanly visible inside the scroll viewport.
 * Returns null when no scroll adjustment is needed.
 */
export function computeSearchScrollTop({
  scrollTop,
  clientHeight,
  scrollHeight,
  itemTop,
  itemBottom,
  groupHeaderTop = null,
  index,
  totalCount,
  paddingTop = 0,
  paddingBottom = 0,
}: SearchScrollParams): number | null {
  if (totalCount <= 0 || clientHeight <= 0 || scrollHeight <= clientHeight) {
    return null
  }

  const maxScrollTop = Math.max(0, scrollHeight - clientHeight)

  if (index <= 0) {
    return scrollTop === 0 ? null : 0
  }

  if (index >= totalCount - 1) {
    return scrollTop === maxScrollTop ? null : maxScrollTop
  }

  const topLimit = scrollTop + paddingTop
  const bottomLimit = scrollTop + clientHeight - paddingBottom

  if (itemTop < topLimit) {
    const canShowHeader =
      groupHeaderTop !== null &&
      groupHeaderTop < itemTop &&
      itemBottom + paddingBottom - (groupHeaderTop - paddingTop) <= clientHeight
    const targetTop = Math.min(
      maxScrollTop,
      Math.max(0, (canShowHeader ? groupHeaderTop : itemTop) - paddingTop),
    )
    return targetTop === scrollTop ? null : targetTop
  }

  if (itemBottom > bottomLimit) {
    const targetTop = Math.min(maxScrollTop, Math.max(0, itemBottom - clientHeight + paddingBottom))
    return targetTop === scrollTop ? null : targetTop
  }

  return null
}

/**
 * Scroll the active option element into view inside its scrollable listbox container.
 */
export function scrollSearchOptionIntoView(
  container: HTMLElement,
  optionEl: HTMLElement,
  index: number,
  totalCount: number,
): void {
  const containerRect = container.getBoundingClientRect()
  const itemRect = optionEl.getBoundingClientRect()

  if (container.clientHeight === 0 || itemRect.height === 0) {
    optionEl.scrollIntoView?.({ block: 'nearest' })
    return
  }

  const style = window.getComputedStyle(container)
  const paddingTop = Number.parseFloat(style.paddingTop) || 0
  const paddingBottom = Number.parseFloat(style.paddingBottom) || 0

  const viewportTop = containerRect.top + container.clientTop
  const itemTop = container.scrollTop + (itemRect.top - viewportTop)
  const itemBottom = container.scrollTop + (itemRect.bottom - viewportTop)

  const prevEl = optionEl.previousElementSibling
  let groupHeaderTop: number | null = null
  if (prevEl && prevEl.getAttribute('role') !== 'option') {
    const prevRect = prevEl.getBoundingClientRect()
    groupHeaderTop = container.scrollTop + (prevRect.top - viewportTop)
  }

  const nextScrollTop = computeSearchScrollTop({
    scrollTop: container.scrollTop,
    clientHeight: container.clientHeight,
    scrollHeight: container.scrollHeight,
    itemTop,
    itemBottom,
    groupHeaderTop,
    index,
    totalCount,
    paddingTop,
    paddingBottom,
  })

  if (nextScrollTop !== null) {
    container.scrollTop = nextScrollTop
  }
}
