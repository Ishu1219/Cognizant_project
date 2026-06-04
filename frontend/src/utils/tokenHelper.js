const TOKEN_KEY = "safetransit_token";
const USER_KEY  = "safetransit_user";

export const saveToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token); //called by loginpage
};

export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY);// called by axiosconfig
};

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);//called by clearAuth
};

export const saveUser = (user) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));//login page
};

export const getUser = () => {
  const user = localStorage.getItem(USER_KEY);//authContext
  return user ? JSON.parse(user) : null;
};

export const removeUser = () => {
  localStorage.removeItem(USER_KEY);//clearAuth
};

export const clearAuth = () => {//called on logout
  removeToken();
  removeUser();
};

export const isAuthenticated = () => { //called by protectedRoute
  return !!getToken();
};