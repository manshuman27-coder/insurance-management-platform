# Project Root & Folder Structure (for VS Code)

Root folder name suggestion: **`insurance-management-platform/`**
(Open this single folder in VS Code as a multi-root-style monorepo with two subfolders: `client` and `server`.)

```
insurance-management-platform/
│
├── client/                        # React + Tailwind frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/             # Button, Modal, Table, Pagination, etc.
│   │   │   ├── customer/
│   │   │   ├── policy/
│   │   │   ├── claim/
│   │   │   ├── premium/
│   │   │   ├── documents/
│   │   │   └── dashboard/
│   │   ├── pages/
│   │   │   ├── auth/                # Login, Register
│   │   │   ├── admin/
│   │   │   ├── agent/
│   │   │   └── customer/
│   │   ├── context/                 # AuthContext, RoleContext (Context API)
│   │   ├── hooks/
│   │   ├── services/                # axios instances + API calls per module
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── customerService.js
│   │   │   ├── policyService.js
│   │   │   ├── claimService.js
│   │   │   ├── premiumService.js
│   │   │   └── documentService.js
│   │   ├── routes/                  # ProtectedRoute, RoleBasedRoute, AppRoutes
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── package.json
│   └── tailwind.config.js
│
├── server/                        # Node.js + Express backend
│   ├── src/
│   │   ├── config/                  # db.js, env config
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── customer.controller.js
│   │   │   ├── policy.controller.js
│   │   │   ├── claim.controller.js
│   │   │   ├── premium.controller.js
│   │   │   ├── document.controller.js
│   │   │   └── report.controller.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── customer.routes.js
│   │   │   ├── policy.routes.js
│   │   │   ├── claim.routes.js
│   │   │   ├── premium.routes.js
│   │   │   ├── document.routes.js
│   │   │   └── report.routes.js
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js    # JWT verify
│   │   │   ├── role.middleware.js    # role-based access
│   │   │   ├── upload.middleware.js  # Multer config
│   │   │   ├── validate.middleware.js
│   │   │   └── error.middleware.js
│   │   ├── validators/               # Zod / express-validator schemas
│   │   ├── services/                 # business logic layer
│   │   ├── utils/                    # helpers, PDF generation, etc.
│   │   ├── uploads/                  # uploaded files (gitignored)
│   │   └── app.js
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── server.js                    # entry point
│   ├── .env
│   └── package.json
│
├── docs/
│   ├── prd.md
│   ├── project-structure.md
│   └── api-collection.postman_json  # Postman collection (added later)
│
├── .gitignore
└── README.md
```

## Notes

- Keep `client` and `server` as two independent Node projects (each with its own `package.json`), both living inside one Git repo.
- `docs/` holds planning artifacts (this PRD + structure file) so they stay versioned with the code.
- `server/src/uploads/` should be `.gitignore`d — uploaded files aren't committed.
- `.env` files (both client and server) must be `.gitignore`d — only commit `.env.example`.
- Prisma schema lives in `server/prisma/schema.prisma` and will define the Users, Customers, Policies, Claims, PremiumPayments, and Documents models with relations.
- This structure maps 1:1 to the modules in the PRD, so each backend module (controller/route/service) has a matching frontend module (page/component/service).
