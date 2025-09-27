import { SignedIn, SignedOut, UserButton, SignInButton } from "@clerk/nextjs";
import Link from "next/link";
import { Button } from "./ui/button";
import { FilePlus2, LogOut } from "lucide-react";
import UpgradeButton from "./UpgradeButton";

function Header() {
  return (
    <div className="flex justify-between bg-white shadow-sm p-5 border-b">
      <Link href="/" className="text-2xl hover:opacity-80 transition-opacity">
        Doc<span className="text-indigo-600">CHAT</span>
      </Link>

      <div className="flex items-center space-x-2">
        <SignedOut>
          <SignInButton mode="modal">
            <Button variant="outline">Sign In</Button>
          </SignInButton>
          <Button asChild>
            <Link href="/">Get Started</Link>
          </Button>
        </SignedOut>

        <SignedIn>
          <Button asChild variant="link" className="hidden md:flex">
            <Link href="/dashboard/upgrade">Pricing</Link>
          </Button>

          <Button asChild variant="outline">
            <Link href="/dashboard">My Documents</Link>
          </Button>

          <Button asChild variant="outline" className="border-indigo-600">
            <Link href="/dashboard/upload">
              <FilePlus2 className="text-indigo-600" />
            </Link>
          </Button>

          <UpgradeButton />
          
          {/* Add a manual logout button alongside UserButton */}
          <div className="flex items-center space-x-2">
            <UserButton afterSignOutUrl="/" />
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/'}
              className="text-red-600 hover:text-red-700"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </SignedIn>
      </div>
    </div>
  );
}

export default Header;