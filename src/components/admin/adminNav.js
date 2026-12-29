import {
  FiGrid,
  FiPackage,
  FiPlusSquare,
  FiShoppingBag,
  FiUsers,
  FiTag,
  FiBarChart2,
  FiBell,
  FiShield,
  FiUploadCloud,
  FiBookOpen,
  FiInstagram,
  FiSearch,
  FiTrendingUp,
} from "react-icons/fi";

// Single source for admin sections: desktop sidebar and the mobile
// admin drawer render the same list, so no section can exist on one
// and be unreachable on the other.
export const ADMIN_NAV_ITEMS = [
  {
    section: "Overview",
    links: [
      { label: "Dashboard",   icon: FiGrid,        to: "/admin/dashboard" },
      { label: "Analytics",   icon: FiBarChart2,    to: "/admin/analytics"  },
    ],
  },
  {
    section: "Catalog",
    links: [
      { label: "Products",    icon: FiPackage,     to: "/admin/products"    },
      { label: "Add Product", icon: FiPlusSquare,   to: "/admin/addProduct"  },
      { label: "Bulk Import", icon: FiUploadCloud,  to: "/admin/bulkImport"  },
      { label: "Categories",  icon: FiTag,          to: "/admin/categories"  },
    ],
  },
  {
    section: "Commerce",
    links: [
      { label: "Orders",        icon: FiShoppingBag, to: "/admin/orders"       },
      { label: "Users",         icon: FiUsers,       to: "/admin/users"        },
      { label: "Notifications", icon: FiBell,        to: "/admin/notifications"},
      { label: "Moderation",    icon: FiShield,      to: "/admin/moderation"   },
      { label: "Blog",          icon: FiBookOpen,    to: "/admin/blog"         },
      { label: "Instagram",     icon: FiInstagram,   to: "/admin/instagram"    },
      { label: "SEO Health",    icon: FiSearch,      to: "/admin/seo"          },
      { label: "Marketing",     icon: FiTrendingUp,  to: "/admin/marketing"    },
    ],
  },
];
