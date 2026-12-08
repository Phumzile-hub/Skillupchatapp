/** Passes the typed email from Log in to Forgot password without putting it in the URL. */
let resetEmail = '';
export const setResetEmail = (email: string) => { resetEmail = email; };
export const takeResetEmail = () => { const e = resetEmail; resetEmail = ''; return e; };
