import React, { Component } from "react";
import { isChunkLoadError, reloadOnceForChunkError, purgeAppCaches } from "../utils/lazyWithRetry";

/**
 * ErrorBoundary component to catch JavaScript errors in child component tree.
 * Displays a fallback UI when an error occurs.
 *
 * Usage:
 * <ErrorBoundary>
 *   <YourComponent />
 * </ErrorBoundary>
 *
 * Or with custom fallback:
 * <ErrorBoundary fallback={<CustomErrorUI />}>
 *   <YourComponent />
 * </ErrorBoundary>
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render shows the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Stale hashed chunk after a new deploy: reload once for fresh assets
    // instead of stranding the user on this error screen.
    if (isChunkLoadError(error) && reloadOnceForChunkError()) return;
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    // Diagnostics: keep the last error locally and show a short reference
    // on screen so a screenshot is enough to identify the failure.
    try {
      localStorage.setItem("ics_last_error", JSON.stringify({
        at: new Date().toISOString(),
        path: window.location.pathname,
        name: error?.name || "Error",
        message: String(error?.message || error || "").slice(0, 300),
      }));
    } catch { /* ignore */ }

    this.setState({
      error,
      errorInfo,
    });

    // Optional: Send error to external logging service
    // this.logErrorToService(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  handleRefreshPage = async () => {
    // A plain reload can reuse a poisoned cached shell; purge first.
    await Promise.race([
      purgeAppCaches(),
      new Promise((r) => setTimeout(r, 800)),
    ]).catch(() => {});
    window.location.reload();
  };

  toggleDetails = () => {
    this.setState((prevState) => ({
      showDetails: !prevState.showDetails,
    }));
  };

  render() {
    const { hasError, error, errorInfo, showDetails } = this.state;
    const { children, fallback, level = "page" } = this.props;

    if (hasError) {
      // If a custom fallback is provided, use it
      if (fallback) {
        return fallback;
      }

      // Plain HTML/CSS fallback: ErrorBoundary is in the entry bundle, so
      // importing MUI + icons here taxed every first load (Lighthouse TBT)
      // for a screen almost nobody sees.
      const btn={padding:"10px 18px",borderRadius:8,border:"1px solid #7b1e2b",background:"#fff",color:"#7b1e2b",fontWeight:600,cursor:"pointer"};
      if (level === "component") {
        return (<div role="alert" style={{margin:8,padding:"12px 16px",borderRadius:8,background:"#fdecea",color:"#7b1e2b",display:"flex",gap:12,alignItems:"center",justifyContent:"space-between"}}>
          <span>Something went wrong loading this section.</span>
          <button type="button" style={btn} onClick={this.handleRetry}>Retry</button></div>);
      }
      return (<div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"70vh",padding:32}}>
        <div style={{maxWidth:600,width:"100%",textAlign:"center",boxShadow:"0 20px 60px rgba(0,0,0,.12)",borderRadius:12,padding:40,background:"#fff"}}>
          <div aria-hidden="true" style={{width:80,height:80,borderRadius:"50%",background:"linear-gradient(135deg,#c62828,#9b2c3d)",color:"#fff",fontSize:40,lineHeight:"80px",margin:"0 auto 24px"}}>!</div>
          <h2 style={{margin:"0 0 12px",color:"#1e293b"}}>Oops! Something went wrong</h2>
          <p style={{color:"#64748b",margin:"0 0 32px"}}>We\'re sorry, but something unexpected happened. Don\'t worry, our team has been notified and we\'re working to fix it.</p>
          <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap",marginBottom:24}}>
            <button type="button" style={{...btn,background:"#7b1e2b",color:"#fff"}} onClick={this.handleRetry}>Try Again</button>
            <button type="button" style={btn} onClick={this.handleGoHome}>Go to Home</button>
            <button type="button" style={btn} onClick={this.handleRefreshPage}>Refresh Page</button>
          </div>
          {error && <p style={{color:"#64748b",fontSize:12,overflowWrap:"anywhere"}}>{error.name||"Error"}: {String(error.message||error).slice(0,160)}</p>}
          {process.env.NODE_ENV==="development" && error && (<div>
            <button type="button" style={{...btn,border:"none"}} onClick={this.toggleDetails}>{showDetails?"Hide Error Details":"Show Error Details"}</button>
            {showDetails && <pre style={{textAlign:"left",maxHeight:200,overflow:"auto",fontSize:12,whiteSpace:"pre-wrap"}}>{error.toString()}{errorInfo?.componentStack||""}</pre>}
          </div>)}
        </div></div>);
    }

    return children;
  }
}

/**
 * Higher-order component to wrap any component with ErrorBoundary
 */
export const withErrorBoundary = (
  WrappedComponent,
  errorBoundaryProps = {},
) => {
  const WithErrorBoundary = (props) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  WithErrorBoundary.displayName = `WithErrorBoundary(${
    WrappedComponent.displayName || WrappedComponent.name || "Component"
  })`;

  return WithErrorBoundary;
};

/**
 * Functional component wrapper for route-level error boundaries
 */
export const RouteErrorBoundary = ({ children }) => (
  <ErrorBoundary level="page">{children}</ErrorBoundary>
);

/**
 * Functional component wrapper for component-level error boundaries
 */
export const ComponentErrorBoundary = ({ children }) => (
  <ErrorBoundary level="component">{children}</ErrorBoundary>
);

export default ErrorBoundary;
