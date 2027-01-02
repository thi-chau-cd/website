'use client'
import { Component, type ReactNode } from 'react'

/** Shown instead of the 3D scene when the browser cannot draw it. */
export class Guard extends Component<{ children: ReactNode; instead?: string }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    return this.state.bad ? <p className="nogl">{this.props.instead ?? 'This browser could not draw the 3D scene.'}</p> : this.props.children
  }
}
