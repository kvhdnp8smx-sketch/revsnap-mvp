# Fix GitHub Authentication

## Issue
Git is trying to use credentials from `rishicmhs2026` account, but the repository belongs to `kvhdnp8smx-sketch`.

## Solution Options

### Option 1: Use Personal Access Token (Recommended)

1. **Create a Personal Access Token:**
   - Go to: https://github.com/settings/tokens
   - Click "Generate new token" > "Generate new token (classic)"
   - Name it: "RevSnap MVP Deployment"
   - Select scopes: Check `repo` (full control of private repositories)
   - Click "Generate token"
   - **Copy the token immediately** (you won't see it again!)

2. **Push using the token:**
   ```bash
   cd /Users/rishihaldar/revsnap-mvp
   git push -u origin main
   ```
   - Username: `kvhdnp8smx-sketch`
   - Password: `PASTE_YOUR_TOKEN_HERE`

3. **Or update the remote URL to include token:**
   ```bash
   git remote set-url origin https://YOUR_TOKEN@github.com/kvhdnp8smx-sketch/revsnap-mvp.git
   git push -u origin main
   ```

### Option 2: Use SSH (Alternative)

1. **Check if you have SSH key for the correct account:**
   ```bash
   ls -la ~/.ssh/id_*.pub
   ```

2. **If you have SSH keys, update remote to use SSH:**
   ```bash
   git remote set-url origin git@github.com:kvhdnp8smx-sketch/revsnap-mvp.git
   git push -u origin main
   ```

3. **If you need to generate SSH key:**
   ```bash
   ssh-keygen -t ed25519 -C "your_email@example.com"
   # Follow prompts, then add to GitHub:
   # https://github.com/settings/ssh/new
   ```

### Option 3: Clear Cached Credentials

If you're on macOS and credentials are cached:

```bash
# Clear cached credentials
git credential-osxkeychain erase
host=github.com
protocol=https
# Press Enter twice

# Then try pushing again - it will prompt for credentials
git push -u origin main
```

## Quick Test

After setting up authentication, verify:

```bash
git remote -v
git push -u origin main
```

## Next Steps After Successful Push

Once your code is on GitHub:
1. ✅ Repository connected
2. ✅ Ready for Vercel deployment (auto-connects to GitHub)
3. ✅ Ready for Heroku deployment
