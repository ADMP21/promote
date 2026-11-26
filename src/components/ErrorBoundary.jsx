import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
    this.autoReloadTimer = null
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'เกิดข้อผิดพลาดในการแสดงผล',
    }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught an error:', error, info)
    if (this.props.autoReloadMs && !this.autoReloadTimer) {
      this.autoReloadTimer = setTimeout(() => {
        window.location.reload()
      }, this.props.autoReloadMs)
    }
  }

  componentWillUnmount() {
    if (this.autoReloadTimer) {
      clearTimeout(this.autoReloadTimer)
    }
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const isDisplay = this.props.variant === 'display'

    return (
      <div
        className={
          isDisplay
            ? 'fixed inset-0 flex flex-col items-center justify-center bg-[#120406] px-6 text-center text-white'
            : 'flex min-h-[60vh] flex-col items-center justify-center px-6 text-center text-slate-700'
        }
      >
        <div
          className={
            isDisplay
              ? 'max-w-md rounded-2xl border border-white/15 bg-black/50 p-8 shadow-2xl backdrop-blur-md'
              : 'glass-card max-w-md rounded-2xl p-8'
          }
        >
          <h2 className={isDisplay ? 'mb-2 text-xl font-bold text-white' : 'mb-2 text-xl font-bold text-slate-800'}>
            ระบบตรวจพบข้อผิดพลาดชั่วคราว
          </h2>
          <p className={isDisplay ? 'mb-5 text-sm text-white/75' : 'mb-5 text-sm text-slate-500'}>
            {this.state.errorMessage}
            {this.props.autoReloadMs ? ' — ระบบจะรีโหลดหน้าจออัตโนมัติในอีกสักครู่' : ''}
          </p>
          <button type="button" onClick={this.handleReload} className="btn-primary">
            โหลดหน้าจอใหม่
          </button>
        </div>
      </div>
    )
  }
}
