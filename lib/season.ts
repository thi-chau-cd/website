import { useSyncExternalStore } from 'react'

/** Lunar New Year 2027 starts on 6 February; its tenth day, the last of Tết here, is 15 February. */
export const TET_ENDS = Date.parse('2027-02-16T00:00:00+07:00')
export const isTet = () => Date.now() < TET_ENDS

const never = () => () => {}
/** For pages built ahead of time: they start with the everyday outfit, then follow the visitor's date. */
export const useTet = () => useSyncExternalStore(never, isTet, () => false)
