// Thin helpers that keep the migrated screens' navigation calls working on TanStack Router.
import React, { useEffect } from "react";
import {
  Link as TsLink,
  useNavigate as useTsNavigate,
  useParams as useTsParams,
  useLocation as useTsLocation,
} from "@tanstack/react-router";

export function useNavigate() {
  const navigate = useTsNavigate();
  return (to: string, opts?: { replace?: boolean }) =>
    navigate({ to: to as never, replace: !!opts?.replace });
}

export function useParams<T extends Record<string, string | undefined>>(): T {
  return useTsParams({ strict: false }) as unknown as T;
}

export function useLocation() {
  const loc = useTsLocation();
  return { pathname: loc.pathname, search: loc.searchStr, hash: loc.hash };
}

function isPathActive(pathname: string, to: string, end?: boolean) {
  if (pathname === to) return true;
  if (end || to === "/") return false;
  return pathname.startsWith(to.endsWith("/") ? to : `${to}/`);
}

type NavLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children"> & {
  to: string;
  end?: boolean;
  className?: string | ((s: { isActive: boolean }) => string);
  children?: React.ReactNode | ((s: { isActive: boolean }) => React.ReactNode);
};

export const NavLink = React.forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ to, end, className, children, ...rest }, ref) => {
    const { pathname } = useTsLocation();
    const isActive = isPathActive(pathname, to, end);
    const cls = typeof className === "function" ? className({ isActive }) : className;
    const kids = typeof children === "function" ? children({ isActive }) : children;
    return (
      <TsLink ref={ref} to={to as never} className={cls} {...(rest as object)}>
        {kids}
      </TsLink>
    );
  },
);
NavLink.displayName = "NavLink";

export const Link = React.forwardRef<
  HTMLAnchorElement,
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }
>(({ to, ...rest }, ref) => <TsLink ref={ref} to={to as never} {...(rest as object)} />);
Link.displayName = "Link";

export function Navigate({ to, replace }: { to: string; replace?: boolean }) {
  const navigate = useTsNavigate();
  useEffect(() => {
    navigate({ to: to as never, replace: !!replace });
  }, [navigate, to, replace]);
  return null;
}
