
//  - login() stores user and token correctly
//  - logout() clears user and token
//  - hasRole() correctly checks user role


import React from "react";
import { render, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "../context/AuthContext";
import * as tokenHelper from "../utils/tokenHelper";

// Mock tokenHelper 
jest.mock("../utils/tokenHelper", () => ({
  saveToken:  jest.fn(),
  saveUser:   jest.fn(),
  clearAuth:  jest.fn(),
  getToken:   jest.fn(() => null),
  getUser:    jest.fn(() => null),
}));

// Mock Appconstants 
jest.mock("../utils/Appconstants", () => ({
  ROLE_DASHBOARD_MAP: {
    ADMINISTRATOR:      "/admin/dashboard",
    DRIVER:             "/driver/dashboard",
    DISPATCHER:         "/dispatcher/dashboard",
    FLEET_MANAGER:      "/fleet/dashboard",
    OPERATIONS_MANAGER: "/ops/dashboard",
    COMPLIANCE_OFFICER: "/compliance/dashboard",
    PASSENGER:          "/passenger/dashboard",
  },
}));

// Test consumer component 
let capturedAuth = null; //store value outside React
const TestConsumer = () => {
  capturedAuth = useAuth(); //reads authContext value
  return <div>Auth Consumer</div>;
};

const renderWithAuth = () => {
  render(
    <AuthProvider>
      <TestConsumer /> 
    </AuthProvider>
  );
};

describe("AuthContext — Login / Logout / Role checks (UC3)", () => {

  beforeEach(() => {
    jest.clearAllMocks();// reset call counts on all mocks
    capturedAuth = null; //reset captured context
    tokenHelper.getToken.mockReturnValue(null); //simulate not logged in
    tokenHelper.getUser.mockReturnValue(null);
  });

  
  test("T1: Initial user and token are null before login", () => {
    renderWithAuth(); //mount the component
    expect(capturedAuth.user).toBeNull();
    expect(capturedAuth.token).toBeNull();
  });

  
  test("T2: login() stores user info and token in context", () => {
    renderWithAuth();
 //triggers state update
    act(() => {
      capturedAuth.login({
        token:  "jwt-token-abc",
        role:   "DRIVER",
        email:  "Ishwarya@test.com",
        name:   "sathya",
        userId: 91,
      });
    });
 // Assert: React state updated correctly
    expect(capturedAuth.user).toEqual({
      role:   "DRIVER",
       email:  "Ishwarya@test.com",
        name:   "sathya",
      userId: 91,
    });
    expect(capturedAuth.token).toBe("jwt-token-abc");

    // Verify stored in localStorage via tokenHelper
    expect(tokenHelper.saveToken).toHaveBeenCalledWith("jwt-token-abc");
    expect(tokenHelper.saveUser).toHaveBeenCalledWith({
      role:   "DRIVER",
       email:  "Ishwarya@test.com",
        name:   "sathya",
      userId: 91,
    });
  });

  test("T3: logout() clears user and token from context", () => {
    renderWithAuth(); //mount the component

    // First login
    act(() => {
      capturedAuth.login({
        token: "jwt-token-abc", role: "DRIVER",
       email:  "Ishwarya@test.com",
        name:   "Ishwarya",
         userId: 91,
      });
    });
    expect(capturedAuth.user).not.toBeNull();

    // Now logout
    act(() => { capturedAuth.logout(); });

    expect(capturedAuth.user).toBeNull();
    expect(capturedAuth.token).toBeNull();
    expect(tokenHelper.clearAuth).toHaveBeenCalledTimes(1);
  });

  test("T4: hasRole() returns true when user role matches", () => {
    renderWithAuth();
    act(() => {
      capturedAuth.login({
        token: "t", role: "DISPATCHER",
        email: "d@test.com", name: "Shree", userId: 20,
      });
    });

    expect(capturedAuth.hasRole("DISPATCHER")).toBe(true);
    expect(capturedAuth.hasRole("ADMINISTRATOR", "DISPATCHER")).toBe(true);
  });

  test("T5: hasRole() returns false when user role does not match", () => {
    renderWithAuth();
    act(() => {
      capturedAuth.login({
        token: "t", role: "DRIVER",
        email: "d@test.com", name: "Test", userId: 10,
      });
    });

    expect(capturedAuth.hasRole("ADMINISTRATOR")).toBe(false);
    expect(capturedAuth.hasRole("DISPATCHER", "FLEET_MANAGER")).toBe(false);
  });

 
   
});
