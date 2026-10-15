import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { ThemeProvider } from './theme/ThemeContext';
import { AuthAndRBACProvider } from './context/AuthAndRBACContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthAndRBACProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthAndRBACProvider>
    </ThemeProvider>
  </React.StrictMode>
);
