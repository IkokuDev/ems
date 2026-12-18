/**
 * Error thrown when a request is well-formed but breaks a domain rule, for
 * example assigning a role the caller may not grant, or inviting an email that
 * already belongs to the organisation.
 *
 * The API maps this to a 409 or 422 response; it never reaches the client as a
 * 500.
 */
export class DomainRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainRuleError";
  }
}
