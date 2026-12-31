import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './layouts/AppLayout';

function App() {
  return (
    <AuthProvider>
      <AppLayout />
    </AuthProvider>
  );
}

export default App;
