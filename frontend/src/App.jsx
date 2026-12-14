import { AuthProvider } from './context/AuthContext';
import { LocaleProvider } from './context/LocaleContext';
import { AppRouter } from './routes/AppRouter';

function App() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </LocaleProvider>
  );
}

export default App;
