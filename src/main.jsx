import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import 'tailwindcss/tailwind.css';
import './theme.css';
import App from './App';
import {AuthProvider} from './auth/AuthProvider';
import {ToastProvider} from './reusable/Toast';
createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><AuthProvider><ToastProvider><App/></ToastProvider></AuthProvider></BrowserRouter></React.StrictMode>);
