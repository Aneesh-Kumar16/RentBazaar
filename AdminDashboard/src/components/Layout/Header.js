import React from 'react';
import { Menu, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../UI/Button';

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left side */}
        <div className="flex items-center">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>

        {/* Right side */}
        <div className="flex items-center space-x-4">

          {/* User menu */}
          <div className="relative">
            <button className="flex items-center space-x-3 p-2 text-sm rounded-md text-gray-700 hover:bg-gray-100">
              <div className="h-8 w-8 bg-gray-300 rounded-full flex items-center justify-center">
                <User className="h-5 w-5 text-gray-600" />
              </div>
              <div className="hidden md:block text-left">
                <p className="font-medium">{user?.username}</p>
                <p className="text-xs text-gray-500">Admin</p>
              </div>
            </button>
          </div>

          {/* Logout button */}
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            className="hidden sm:flex"
          >
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;
