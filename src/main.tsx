import { createRoot } from "react-dom/client";
import { store } from "./app/store";
import { restoreSession } from "./features/auth/authSlice";
import { startSocketLifecycle } from "./features/auth/socketLifecycle";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";

// main.tsx — thứ tự quan trọng: nghe sự kiện đứt TRƯỚC, khôi phục phiên SAU
startSocketLifecycle(store);
store.dispatch(restoreSession());

createRoot(document.getElementById('root')!).render(
    <Provider store={store}>
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    </Provider>,
);