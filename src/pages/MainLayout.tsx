import { Outlet } from "react-router-dom";
import Sidebar from "@/components/Components/SideBar";

export default function MainLayout() {
  return (
    <div className="layout">
      <Sidebar />
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
