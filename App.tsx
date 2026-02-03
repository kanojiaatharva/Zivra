
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { NewGeneration } from './pages/NewGeneration';
import { Jobs } from './pages/Jobs';
import { Products } from './pages/Products';
import { Billing } from './pages/Billing';
import { Testing } from './pages/Testing';
import { About } from './pages/About';
import { Storefront } from './pages/Storefront';
import { Settings } from './pages/Settings';

const App = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/new" element={<NewGeneration />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/products" element={<Products />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/testing" element={<Testing />} />
        <Route path="/about" element={<About />} />
        <Route path="/storefront" element={<Storefront />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </Layout>
  );
};

export default App;
