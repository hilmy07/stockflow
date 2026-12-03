import { createBrowserRouter, RouterProvider } from "react-router-dom";
import HomePage from "./pages/HomePage";
import ProductPage from "./pages/ProductPage";
import OrderPage from "./pages/OrderPage";
import MainLayout from "./layouts/MainLayout";

function App() {
  const router = createBrowserRouter([
    {
      path: "*",
      element: <div>404 Not Found</div>,
    },
    {
      path: "/",
      element: <MainLayout />,
      children: [
        {
          index: true,
          element: <HomePage />,
        },
      ],
    },
    {
      path: "/product",
      element: <MainLayout />,
      children: [
        {
          index: true,
          element: <ProductPage />,
        },
      ],
    },
    {
      path: "/order",
      element: <MainLayout />,
      children: [
        {
          index: true,
          element: <OrderPage />,
        },
      ],
    },
  ]);
  return (
    <>
      <RouterProvider router={router} />;
    </>
  );
}

export default App;
