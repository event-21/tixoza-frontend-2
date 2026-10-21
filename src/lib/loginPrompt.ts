// Lets any component ask for the login dialog; the navbar owns it and listens for this event.
const EVENT = "tixoza:open-login";

export function requestLogin() {
  window.dispatchEvent(new Event(EVENT));
}

export function onLoginRequest(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
