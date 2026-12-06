import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AdventureGamePage } from './pages/AdventureGamePage';
import { CharacterPrototypeTestScene } from './pages/CharacterPrototypeTestScene';

export const App: React.FC = () => {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-investigation-base text-investigation-text font-sans antialiased">
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<AdventureGamePage />} />
          <Route path="/game" element={<AdventureGamePage />} />
          <Route path="/adventure" element={<AdventureGamePage />} />
          <Route path="/test-room" element={<CharacterPrototypeTestScene />} />
          <Route path="/character-test" element={<CharacterPrototypeTestScene />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </div>
  );
};

export default App;
