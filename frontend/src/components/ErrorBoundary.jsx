import React from 'react';
export default class ErrorBoundary extends React.Component{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<main className="boot"><div className="panel"><h1>Something went wrong</h1><p>Reload the workspace to continue.</p><button onClick={()=>window.location.reload()}>Reload workspace</button></div></main>:this.props.children}
}
