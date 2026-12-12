import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './ui/App.jsx';
import './ui/styles.css';
import './ui/dashboard.css';
import './ui/portals.css';
import './ui/portal.css';
import './ui/Portals.css';
import './ui/auth-theme.css';
import './ui/homepage-theme.css';
import './ui/scene-3d.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>,
);
