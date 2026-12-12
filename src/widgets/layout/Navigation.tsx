import {
    ArchiveBoxIcon,
    AcademicCapIcon,
    BriefcaseIcon,
    ChatBubbleLeftRightIcon,
    CodeBracketIcon,
    Cog8ToothIcon,
    DocumentTextIcon,
    IdentificationIcon,
    StarIcon,
    UserIcon,
    UsersIcon,
    WrenchScrewdriverIcon,
} from "@heroicons/react/24/solid"
import { Drawer, Tooltip } from "@mantine/core"
import type { ComponentType, SVGProps } from "react"
import { PAGE_NAMES, navigate } from "@/shared/lib/navigation"
import type { ActivePage, PageId } from "@/shared/lib/navigation"
import classes from "@/widgets/layout/Shell.module.css"

type NavigationProps = {
    active: ActivePage
    opened: boolean
    onClose: () => void
}

type NavigationTab = {
    id: PageId
    Icon: ComponentType<SVGProps<SVGSVGElement>>
}

const mainTabs: NavigationTab[] = [
    { id: "about", Icon: UserIcon },
    { id: "information", Icon: IdentificationIcon },
    { id: "education", Icon: AcademicCapIcon },
    { id: "skill", Icon: WrenchScrewdriverIcon },
    { id: "work", Icon: BriefcaseIcon },
    { id: "project", Icon: CodeBracketIcon },
    { id: "certificate", Icon: DocumentTextIcon },
    { id: "achievement", Icon: StarIcon },
    { id: "reference", Icon: UsersIcon },
]

const secondaryTabs: NavigationTab[] = [
    { id: "config", Icon: Cog8ToothIcon },
    { id: "data", Icon: ArchiveBoxIcon },
]

const Brand = () => (
    <span className={classes.brand} aria-hidden="true">
        RM
    </span>
)

const ChatEntry = ({ className }: { className: string }) => (
    <button type="button" className={className} aria-disabled="true">
        <ChatBubbleLeftRightIcon className={classes.icon} aria-hidden="true" />
        <span className={classes.chatText}>
            Chat assistant <small className={classes.chatNote}>Disabled for now</small>
        </span>
    </button>
)

export default function Navigation({ active, opened, onClose }: NavigationProps) {
    const railItem = ({ id, Icon }: NavigationTab) => (
        <Tooltip
            key={id}
            label={PAGE_NAMES[id]}
            position="right"
            openDelay={150}
            events={{ hover: true, focus: true, touch: false }}
            withinPortal={false}
            floatingStrategy="fixed"
            classNames={{ tooltip: classes.tooltip }}
        >
            <button
                type="button"
                className={classes.railItem}
                aria-label={PAGE_NAMES[id]}
                aria-current={active === id ? "page" : undefined}
                onClick={() => navigate(id)}
            >
                <Icon className={classes.icon} aria-hidden="true" />
            </button>
        </Tooltip>
    )

    const listItem = ({ id, Icon }: NavigationTab) => (
        <button
            key={id}
            type="button"
            className={classes.listItem}
            aria-current={active === id ? "page" : undefined}
            onClick={() => {
                navigate(id)
                onClose()
            }}
        >
            <Icon className={classes.icon} aria-hidden="true" />
            {PAGE_NAMES[id]}
        </button>
    )

    return (
        <>
            <nav data-testid="editor-sidebar-desktop" aria-label="Sections" className={classes.rail}>
                <div className={classes.brandRow}>
                    <Brand />
                </div>
                <div data-testid="editor-sidebar-main-group" className={classes.railMain}>
                    {mainTabs.map(railItem)}
                </div>
                <div className={classes.divider} />
                <div data-testid="editor-sidebar-secondary-group" className={classes.railBottom}>
                    {secondaryTabs.map(railItem)}
                </div>
            </nav>

            <Drawer
                opened={opened}
                onClose={onClose}
                position="left"
                title={
                    <>
                        <Brand />
                        Resume Makinator
                    </>
                }
                closeButtonProps={{ "aria-label": "Close sections" }}
                classNames={{
                    root: classes.navDrawerRoot,
                    content: classes.drawerContent,
                    header: classes.drawerHeader,
                    title: classes.drawerTitle,
                    body: classes.drawerBody,
                }}
            >
                <nav aria-label="Sections" className={classes.navList}>
                    {mainTabs.map(listItem)}
                    <div className={classes.divider} />
                    {secondaryTabs.map(listItem)}
                </nav>
                <ChatEntry className={classes.chatRow} />
            </Drawer>

            <ChatEntry className={classes.chatTab} />
        </>
    )
}
