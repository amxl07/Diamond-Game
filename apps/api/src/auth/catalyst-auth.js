// Production sign-in: Catalyst Authentication. The signed-in Catalyst user is matched to an app user by email.
// Catalyst's FAQ notes getCurrentUser() returns null (or runs as admin) when the request is not authenticated,
// so anything other than a confirmed app user is treated as not signed in.
export function catalystAuth() {
  return {
    async resolve(req, backend) {
      const app = req.catalyst;
      if (!app) return null;
      let cu = null;
      try { cu = await app.userManagement().getCurrentUser(); } catch (e) { return null; }
      if (!cu || !cu.email_id) return null;
      const u = await backend.userByEmail(cu.email_id);
      return u && u.active !== false ? u.id : null;
    }
  };
}
