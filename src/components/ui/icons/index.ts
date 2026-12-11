"use client";

/**
 * The app's icons. Names match lucide-react so imports only change their source. Icons the
 * design system draws with line-md are animated (they play once when their control is hovered,
 * focused or tapped, see IconAnimator); the rest are lucide's own. Generated from the design
 * system's lucide → line-md map; add new icons here.
 */
import {
  Accessibility as LucideAccessibility,
  Activity as LucideActivity,
  AlertCircle as LucideAlertCircle,
  Archive as LucideArchive,
  Armchair as LucideArmchair,
  ArrowDown as LucideArrowDown,
  ArrowDownRight as LucideArrowDownRight,
  ArrowLeft as LucideArrowLeft,
  ArrowRight as LucideArrowRight,
  ArrowUp as LucideArrowUp,
  ArrowUpDown as LucideArrowUpDown,
  ArrowUpRight as LucideArrowUpRight,
  Baby as LucideBaby,
  Ban as LucideBan,
  Banknote as LucideBanknote,
  Bell as LucideBell,
  Building2 as LucideBuilding2,
  CalendarClock as LucideCalendarClock,
  CalendarDays as LucideCalendarDays,
  CalendarX as LucideCalendarX,
  CameraOff as LucideCameraOff,
  Car as LucideCar,
  CarFront as LucideCarFront,
  Check as LucideCheck,
  ChevronLeft as LucideChevronLeft,
  ChevronRight as LucideChevronRight,
  ChevronsLeft as LucideChevronsLeft,
  ChevronsRight as LucideChevronsRight,
  CircleAlert as LucideCircleAlert,
  CircleCheck as LucideCircleCheck,
  CircleCheckBig as LucideCircleCheckBig,
  CircleParking as LucideCircleParking,
  CircleX as LucideCircleX,
  Clapperboard as LucideClapperboard,
  Clock as LucideClock,
  Clock3 as LucideClock3,
  Coffee as LucideCoffee,
  Columns3 as LucideColumns3,
  Copy as LucideCopy,
  CreditCard as LucideCreditCard,
  Download as LucideDownload,
  ExternalLink as LucideExternalLink,
  Eye as LucideEye,
  EyeOff as LucideEyeOff,
  FileDown as LucideFileDown,
  FileText as LucideFileText,
  Film as LucideFilm,
  Gauge as LucideGauge,
  Grid3x3 as LucideGrid3x3,
  Hash as LucideHash,
  Hourglass as LucideHourglass,
  Image as LucideImage,
  ImageOff as LucideImageOff,
  ImagePlus as LucideImagePlus,
  Images as LucideImages,
  Info as LucideInfo,
  Landmark as LucideLandmark,
  LayoutDashboard as LucideLayoutDashboard,
  Link2 as LucideLink2,
  List as LucideList,
  LoaderCircle as LucideLoaderCircle,
  LogOut as LucideLogOut,
  Mail as LucideMail,
  MailPlus as LucideMailPlus,
  MapPin as LucideMapPin,
  Menu as LucideMenu,
  MessageCircle as LucideMessageCircle,
  Minus as LucideMinus,
  Moon as LucideMoon,
  Navigation as LucideNavigation,
  Pause as LucidePause,
  Pencil as LucidePencil,
  Phone as LucidePhone,
  Play as LucidePlay,
  Plus as LucidePlus,
  QrCode as LucideQrCode,
  RefreshCw as LucideRefreshCw,
  RotateCcw as LucideRotateCcw,
  RotateCw as LucideRotateCw,
  Rows3 as LucideRows3,
  ScanLine as LucideScanLine,
  ScanQrCode as LucideScanQrCode,
  Search as LucideSearch,
  Send as LucideSend,
  ShieldCheck as LucideShieldCheck,
  SlidersHorizontal as LucideSlidersHorizontal,
  Smartphone as LucideSmartphone,
  Sparkles as LucideSparkles,
  Store as LucideStore,
  Sun as LucideSun,
  Ticket as LucideTicket,
  TicketCheck as LucideTicketCheck,
  Trash2 as LucideTrash2,
  TriangleAlert as LucideTriangleAlert,
  Heart as LucideHeart,
  Upload as LucideUpload,
  UserCog as LucideUserCog,
  UserPlus as LucideUserPlus,
  UserRound as LucideUserRound,
  UserRoundPen as LucideUserRoundPen,
  Users as LucideUsers,
  UtensilsCrossed as LucideUtensilsCrossed,
  Volume2 as LucideVolume2,
  VolumeX as LucideVolumeX,
  Wallet as LucideWallet,
  X as LucideX,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import { animated } from "./animated-icon";

export type { LucideIcon, LucideProps };

export const Accessibility: LucideIcon = animated("person", LucideAccessibility, "Accessibility");
export const Activity: LucideIcon = animated("gauge", LucideActivity, "Activity");
export const AlertCircle: LucideIcon = animated("alert-circle", LucideAlertCircle, "AlertCircle");
export const Archive: LucideIcon = animated("folder-multiple", LucideArchive, "Archive");
export const Armchair: LucideIcon = animated("person", LucideArmchair, "Armchair");
export const ArrowDown: LucideIcon = animated("arrow-down", LucideArrowDown, "ArrowDown");
export const ArrowDownRight: LucideIcon = animated("arrow-down", LucideArrowDownRight, "ArrowDownRight");
export const ArrowLeft: LucideIcon = animated("arrow-left", LucideArrowLeft, "ArrowLeft");
export const ArrowRight: LucideIcon = animated("arrow-right", LucideArrowRight, "ArrowRight");
export const ArrowUp: LucideIcon = animated("arrow-up", LucideArrowUp, "ArrowUp");
export const ArrowUpDown: LucideIcon = animated("arrows-vertical", LucideArrowUpDown, "ArrowUpDown");
export const ArrowUpRight: LucideIcon = animated("navigation-right-up", LucideArrowUpRight, "ArrowUpRight");
export const Baby: LucideIcon = animated("emoji-smile", LucideBaby, "Baby");
export const Ban: LucideIcon = animated("cancel", LucideBan, "Ban");
export const Banknote: LucideIcon = animated("text-box", LucideBanknote, "Banknote");
export const Bell: LucideIcon = animated("bell", LucideBell, "Bell");
export const Building2: LucideIcon = animated("home", LucideBuilding2, "Building2");
export const CalendarClock: LucideIcon = animated("calendar", LucideCalendarClock, "CalendarClock");
export const CalendarDays: LucideIcon = animated("calendar", LucideCalendarDays, "CalendarDays");
export const CalendarX: LucideIcon = animated("calendar", LucideCalendarX, "CalendarX");
export const Car: LucideIcon = animated("steering", LucideCar, "Car");
export const CarFront: LucideIcon = animated("steering", LucideCarFront, "CarFront");
export const Check: LucideIcon = animated("confirm", LucideCheck, "Check");
export const ChevronLeft: LucideIcon = animated("chevron-left", LucideChevronLeft, "ChevronLeft");
export const ChevronRight: LucideIcon = animated("chevron-right", LucideChevronRight, "ChevronRight");
export const CircleAlert: LucideIcon = animated("alert-circle", LucideCircleAlert, "CircleAlert");
export const CircleCheck: LucideIcon = animated("confirm-circle", LucideCircleCheck, "CircleCheck");
export const CircleCheckBig: LucideIcon = animated("confirm-circle", LucideCircleCheckBig, "CircleCheckBig");
export const CircleParking: LucideIcon = animated("brake-parking", LucideCircleParking, "CircleParking");
export const CircleX: LucideIcon = animated("close-circle", LucideCircleX, "CircleX");
export const Clapperboard: LucideIcon = animated("monitor", LucideClapperboard, "Clapperboard");
export const Clock: LucideIcon = animated("speed", LucideClock, "Clock");
export const Clock3: LucideIcon = animated("speed", LucideClock3, "Clock3");
export const Coffee: LucideIcon = animated("coffee", LucideCoffee, "Coffee");
export const Columns3: LucideIcon = animated("grid-3", LucideColumns3, "Columns3");
export const Copy: LucideIcon = animated("clipboard", LucideCopy, "Copy");
export const CreditCard: LucideIcon = animated("text-box", LucideCreditCard, "CreditCard");
export const Download: LucideIcon = animated("download", LucideDownload, "Download");
export const ExternalLink: LucideIcon = animated("external-link", LucideExternalLink, "ExternalLink");
export const Eye: LucideIcon = animated("watch", LucideEye, "Eye");
export const EyeOff: LucideIcon = animated("watch-off", LucideEyeOff, "EyeOff");
export const FileDown: LucideIcon = animated("download", LucideFileDown, "FileDown");
export const FileText: LucideIcon = animated("document", LucideFileText, "FileText");
export const Film: LucideIcon = animated("monitor", LucideFilm, "Film");
export const Gauge: LucideIcon = animated("gauge", LucideGauge, "Gauge");
export const Grid3x3: LucideIcon = animated("grid-3", LucideGrid3x3, "Grid3x3");
export const Hash: LucideIcon = animated("hash", LucideHash, "Hash");
export const Hourglass: LucideIcon = animated("loading-alt-loop", LucideHourglass, "Hourglass");
export const Image: LucideIcon = animated("image", LucideImage, "Image");
export const ImagePlus: LucideIcon = animated("image", LucideImagePlus, "ImagePlus");
export const Images: LucideIcon = animated("image", LucideImages, "Images");
export const Info: LucideIcon = animated("alert-circle", LucideInfo, "Info");
export const Landmark: LucideIcon = animated("home", LucideLandmark, "Landmark");
export const LayoutDashboard: LucideIcon = animated("grid-3", LucideLayoutDashboard, "LayoutDashboard");
export const Link2: LucideIcon = animated("link", LucideLink2, "Link2");
export const List: LucideIcon = animated("list", LucideList, "List");
export const LogOut: LucideIcon = animated("logout", LucideLogOut, "LogOut");
export const Mail: LucideIcon = animated("email", LucideMail, "Mail");
export const MailPlus: LucideIcon = animated("email", LucideMailPlus, "MailPlus");
export const MapPin: LucideIcon = animated("map-marker", LucideMapPin, "MapPin");
export const Menu: LucideIcon = animated("menu", LucideMenu, "Menu");
export const MessageCircle: LucideIcon = animated("chat-round", LucideMessageCircle, "MessageCircle");
export const Minus: LucideIcon = animated("minus", LucideMinus, "Minus");
export const Moon: LucideIcon = animated("moon", LucideMoon, "Moon");
export const Navigation: LucideIcon = animated("navigation-right-up", LucideNavigation, "Navigation");
export const Pause: LucideIcon = animated("pause", LucidePause, "Pause");
export const Pencil: LucideIcon = animated("pencil", LucidePencil, "Pencil");
export const Phone: LucideIcon = animated("phone", LucidePhone, "Phone");
export const Play: LucideIcon = animated("play", LucidePlay, "Play");
export const Plus: LucideIcon = animated("plus", LucidePlus, "Plus");
export const QrCode: LucideIcon = animated("grid-3", LucideQrCode, "QrCode");
export const RefreshCw: LucideIcon = animated("round-360", LucideRefreshCw, "RefreshCw");
export const RotateCcw: LucideIcon = animated("backup-restore", LucideRotateCcw, "RotateCcw");
export const RotateCw: LucideIcon = animated("round-360", LucideRotateCw, "RotateCw");
export const Rows3: LucideIcon = animated("list-3", LucideRows3, "Rows3");
export const ScanLine: LucideIcon = animated("search", LucideScanLine, "ScanLine");
export const ScanQrCode: LucideIcon = animated("grid-3", LucideScanQrCode, "ScanQrCode");
export const Search: LucideIcon = animated("search", LucideSearch, "Search");
export const Send: LucideIcon = animated("telegram", LucideSend, "Send");
export const ShieldCheck: LucideIcon = animated("security", LucideShieldCheck, "ShieldCheck");
export const SlidersHorizontal: LucideIcon = animated("filter", LucideSlidersHorizontal, "SlidersHorizontal");
export const Smartphone: LucideIcon = animated("cellphone", LucideSmartphone, "Smartphone");
export const Sparkles: LucideIcon = animated("star-alt", LucideSparkles, "Sparkles");
export const Store: LucideIcon = animated("home-md", LucideStore, "Store");
export const Sun: LucideIcon = animated("sunny", LucideSun, "Sun");
export const Ticket: LucideIcon = animated("text-box", LucideTicket, "Ticket");
export const TicketCheck: LucideIcon = animated("clipboard-check", LucideTicketCheck, "TicketCheck");
export const Trash2: LucideIcon = animated("trash", LucideTrash2, "Trash2");
export const TriangleAlert: LucideIcon = animated("alert", LucideTriangleAlert, "TriangleAlert");
export const Upload: LucideIcon = animated("upload", LucideUpload, "Upload");
export const UserCog: LucideIcon = animated("cog", LucideUserCog, "UserCog");
export const UserPlus: LucideIcon = animated("account-add", LucideUserPlus, "UserPlus");
export const UserRound: LucideIcon = animated("account", LucideUserRound, "UserRound");
export const UserRoundPen: LucideIcon = animated("edit", LucideUserRoundPen, "UserRoundPen");
export const Users: LucideIcon = animated("account", LucideUsers, "Users");
export const UtensilsCrossed: LucideIcon = animated("pizza", LucideUtensilsCrossed, "UtensilsCrossed");
export const Volume2: LucideIcon = animated("volume-high", LucideVolume2, "Volume2");
export const VolumeX: LucideIcon = animated("volume-remove", LucideVolumeX, "VolumeX");
export const Wallet: LucideIcon = animated("briefcase", LucideWallet, "Wallet");
export const X: LucideIcon = animated("close", LucideX, "X");
export const CameraOff: LucideIcon = LucideCameraOff;
export const ChevronsLeft: LucideIcon = LucideChevronsLeft;
export const ChevronsRight: LucideIcon = LucideChevronsRight;
export const Heart: LucideIcon = LucideHeart;
export const ImageOff: LucideIcon = LucideImageOff;
export const LoaderCircle: LucideIcon = LucideLoaderCircle;

export { IconAnimator } from "./icon-animator";
