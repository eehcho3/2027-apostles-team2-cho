import type { RouteObject } from "react-router";
import App from "./App";
import Home from "./pages/Home";

export const routes: RouteObject[] = [
  {
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: "status", element: <Home /> },
      { path: "monthly", element: <Home /> },
      { path: "2027", element: <Home /> },
      { path: "*", element: <Home /> },
    ],
  },
];
