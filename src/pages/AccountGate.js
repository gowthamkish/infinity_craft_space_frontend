import React from "react";
import { useSelector } from "react-redux";
import { RouteLoader } from "../components/Loader";
import Account from "./Account";
import GuestAccount from "./GuestAccount";

// /account: signed-in users get their account; guests get a clear
// Login / Sign Up landing instead of a silent bounce to /login
// (the mobile Account tab is now the home for auth entry points).
export default function AccountGate() {
  const user = useSelector((state) => state.auth.user);
  const loading = useSelector((state) => state.auth.loading);

  if (loading) return <RouteLoader />;
  return user ? <Account /> : <GuestAccount />;
}
