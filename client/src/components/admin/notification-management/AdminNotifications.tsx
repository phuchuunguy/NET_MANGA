"use client";

import axios from "@/components/config/axios";
import { socket } from "@/lib/socket";
import { useCallback, useEffect, useState } from "react";
import CreateNotification from "./CreateNotification";
import ModalActionsNotification from "./ModalActionsNotification";
import TableNotification from "./TableNotification";
import { Spin } from "antd";

const AdminNotifications = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const response: any = await axios.get("/admin/notifications");
      setNotifications(response?.data?.notifications ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    const handleNotificationRefresh = () => {
      refreshNotifications();
    };

    socket.on("refresh-notifications", handleNotificationRefresh);
    return () => {
      socket.off("refresh-notifications", handleNotificationRefresh);
    };
  }, [refreshNotifications]);

  return (
    <div className="flex flex-col border border-gray-200 p-4 rounded-md gap-6">
      <h3 className="text-lg font-bold">Quản lý thông báo</h3>
      <CreateNotification />
      <Spin spinning={loading}>
        <TableNotification data={notifications} onChanged={refreshNotifications} />
      </Spin>
      <ModalActionsNotification onChanged={refreshNotifications} />
    </div>
  );
};

export default AdminNotifications;
