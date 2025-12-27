import * as React from "react"
import { Home, Settings, User, LogOut, ChartPie, Shield, CreditCard, Bug, Webhook } from "lucide-react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarRail,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ModeToggle } from "@/components/mode-toggle"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { RBACWrapper } from "@/components/RBACWrapper"
import { ReportIssueDialog } from "@/components/ReportIssueDialog"

const items = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: Home,
  },
  {
    title: "Profile",
    url: "/profile",
    icon: User,
  },
  {
    title: "Billing",
    url: "/billing",
    icon: CreditCard,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
]

const adminItems = [
  {
    title: "User Management",
    url: "/admin/users",
    icon: Shield,
  },
  {
    title: "Webhook Events",
    url: "/admin/webhooks",
    icon: Webhook,
  },
]

export function AppSidebar({ ...props }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  
  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.first_name && user?.last_name 
    ? `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()
    : 'U'
  
  return (
    <Sidebar collapsible="icon" {...props}>
       <SidebarHeader>
           <div className="flex items-center gap-2 px-2 py-2">
               <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                   <ChartPie className="size-4" />
               </div>
               <span className="font-semibold text-lg group-data-[collapsible=icon]:hidden">MyApp</span>
           </div>
       </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Application</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location.pathname === item.url}
                    tooltip={item.title}
                  >
                    <Link to={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <RBACWrapper permission="system:admin">
          <SidebarGroup>
            <SidebarGroupLabel>Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={location.pathname === item.url}
                      tooltip={item.title}
                    >
                      <Link to={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </RBACWrapper>
      </SidebarContent>
      <SidebarFooter>
          <div className="p-2 space-y-2">
             <div className="flex items-center justify-between">
                <ModeToggle />
                <Avatar className="h-8 w-8">
                     <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
             </div>
             <Button 
                variant="ghost" 
                className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                onClick={handleLogout}
             >
                <LogOut className="h-4 w-4" />
                <span className="group-data-[collapsible=icon]:hidden">Logout</span>
             </Button>
             <ReportIssueDialog>
                <Button 
                   variant="outline" 
                   className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                >
                   <Bug className="h-4 w-4" />
                   <span className="group-data-[collapsible=icon]:hidden">Report Issue</span>
                </Button>
             </ReportIssueDialog>
          </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
