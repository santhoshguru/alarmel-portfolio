import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@fontsource/rozha-one/400.css'
import '@fontsource/hind-madurai/400.css'
import '@fontsource/hind-madurai/500.css'
import '@fontsource/hind-madurai/600.css'
import '@fontsource/hind-madurai/700.css'
import './index.css'

const root = document.getElementById('root')
// The built page already holds the HTML (scripts/prerender.mjs); `npm run dev` starts empty.
if (root.hasChildNodes()) ReactDOM.hydrateRoot(root, <App />)
else ReactDOM.createRoot(root).render(<App />)
