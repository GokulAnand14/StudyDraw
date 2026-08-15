import { useI18n } from "@excalidraw/excalidraw/i18n";
import { WelcomeScreen } from "@excalidraw/excalidraw/index";
import React from "react";
import { NotebookIcon, CloudDriveIcon } from "./icons/studydrawIcons";

export const AppWelcomeScreen: React.FC<{
  onCollabDialogOpen: () => any;
  isCollabEnabled: boolean;
  onOpenNotebooks?: () => void;
  onOpenGoogleDrive?: () => void;
}> = React.memo((props) => {
  const { t } = useI18n();

  return (
    <WelcomeScreen>
      <WelcomeScreen.Hints.MenuHint>
        {t("welcomeScreen.app.menuHint")}
      </WelcomeScreen.Hints.MenuHint>
      <WelcomeScreen.Hints.ToolbarHint />
      <WelcomeScreen.Hints.HelpHint />
      <WelcomeScreen.Center>
        <WelcomeScreen.Center.Logo />
        <WelcomeScreen.Center.Heading>
          StudyDraw • Whiteboard for Students
          <br />
          <span style={{ fontSize: "0.95rem", fontWeight: 400, opacity: 0.8 }}>
            Hand-drawn diagrams & notes auto-saved to Google Drive
          </span>
        </WelcomeScreen.Center.Heading>
        <WelcomeScreen.Center.Menu>
          {props.onOpenNotebooks && (
            <WelcomeScreen.Center.MenuItem
              onSelect={props.onOpenNotebooks}
              icon={<NotebookIcon size={18} />}
            >
              Study Notebooks
            </WelcomeScreen.Center.MenuItem>
          )}
          <WelcomeScreen.Center.MenuItemLoadScene />
          <WelcomeScreen.Center.MenuItemHelp />
          {props.isCollabEnabled && (
            <WelcomeScreen.Center.MenuItemLiveCollaborationTrigger
              onSelect={() => props.onCollabDialogOpen()}
            />
          )}
          {props.onOpenGoogleDrive && (
            <WelcomeScreen.Center.MenuItem
              onSelect={props.onOpenGoogleDrive}
              icon={<CloudDriveIcon size={18} />}
            >
              Google Drive
            </WelcomeScreen.Center.MenuItem>
          )}
        </WelcomeScreen.Center.Menu>
      </WelcomeScreen.Center>
    </WelcomeScreen>
  );
});
