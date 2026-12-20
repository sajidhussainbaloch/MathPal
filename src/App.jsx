import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login.jsx';
import ProfilePicker from './pages/ProfilePicker.jsx';
import Home from './pages/Home.jsx';
import Practice from './pages/Practice.jsx';
import Placement from './pages/Placement.jsx';
import Summary from './pages/Summary.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Progress from './pages/Progress.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/profiles" element={<ProfilePicker />} />
      <Route path="/home" element={<Home />} />
      <Route path="/practice" element={<Practice />} />
      <Route path="/placement" element={<Placement />} />
      <Route path="/summary" element={<Summary />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/progress" element={<Progress />} />
    </Routes>
  );
}
