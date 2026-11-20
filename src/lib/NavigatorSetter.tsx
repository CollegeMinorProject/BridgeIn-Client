import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { setNavigate } from "./Navigation";

/**
 * Mount this once, inside <BrowserRouter> (e.g. right inside <App />),
 * so axiosCall's interceptor can navigate without being a hook itself.
 */
export default function NavigationSetter() {
  const navigate = useNavigate();

  useEffect(() => {
    setNavigate(navigate);
  }, [navigate]);

  return null;
}
