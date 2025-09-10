import { Outlet } from "react-router-dom";

function Root() {
  return (
    <div className="root-container">
      <Outlet />
    </div>
  );
}

export default Root;
