import { Component } from 'react';

// Keep the failure local to one optional surface. React catches render,
// lazy import and effect errors. Frame and asset callbacks use fail directly.
export default class GraphicsBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  fail = () => this.setState({ failed: true });

  render() {
    if (this.state.failed || this.props.disabled) return this.props.fallback ?? null;
    return this.props.children(this.fail);
  }
}
