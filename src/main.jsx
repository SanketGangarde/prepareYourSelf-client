import React from 'react';
import ReactDOM from 'react-dom/client';
import { installApiFetch } from './utils/installApiFetch';
import App from './App';
import './index.css';

installApiFetch();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
