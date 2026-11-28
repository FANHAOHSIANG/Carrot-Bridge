.class public final Lcom/navipilot/obf/WideNativePreTrace;
.super Ljava/lang/Object;

# Raw diagnostic output only. No writes to qV, wV, R4 or navigation state.
.method public static capture(Lcom/navipilot/obf/qV;Lcom/navipilot/obf/wV;)V
    .locals 6
    :try_start
    if-eqz p0, :done
    if-eqz p1, :done
    new-instance v0, Lorg/json/JSONObject;
    invoke-direct {v0}, Lorg/json/JSONObject;-><init>()V
    const-string v1, "schema"
    const/4 v2, 0x1
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "control_input"
    const/4 v2, 0x0
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;Z)Lorg/json/JSONObject;
    const-string v1, "raw_limit_kph"
    iget v2, p0, Lcom/navipilot/obf/qV;->a:I
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "corrected_limit_kph"
    iget v2, p0, Lcom/navipilot/obf/qV;->b:I
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "road_type"
    iget-object v2, p0, Lcom/navipilot/obf/qV;->c:Ljava/lang/Integer;
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    const-string v1, "input_distance_m"
    iget v2, p0, Lcom/navipilot/obf/qV;->d:I
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "previous_output_kph"
    iget v2, p0, Lcom/navipilot/obf/qV;->f:I
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "current_road_mentions_ramp"
    iget-boolean v2, p0, Lcom/navipilot/obf/qV;->i:Z
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;Z)Lorg/json/JSONObject;
    const-string v1, "route_generation"
    iget-wide v2, p0, Lcom/navipilot/obf/qV;->g:J
    invoke-virtual {v0, v1, v2, v3}, Lorg/json/JSONObject;->put(Ljava/lang/String;J)Lorg/json/JSONObject;
    const-string v1, "received_at_ms"
    iget-wide v2, p0, Lcom/navipilot/obf/qV;->h:J
    invoke-virtual {v0, v1, v2, v3}, Lorg/json/JSONObject;->put(Ljava/lang/String;J)Lorg/json/JSONObject;
    const-string v1, "output_kph"
    iget v2, p1, Lcom/navipilot/obf/wV;->a:I
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "target_kph"
    iget-object v2, p1, Lcom/navipilot/obf/wV;->b:Ljava/lang/Integer;
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    const-string v1, "remaining_distance_m"
    iget v2, p1, Lcom/navipilot/obf/wV;->d:I
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v1, "transition_type"
    iget-object v2, p1, Lcom/navipilot/obf/wV;->c:Lcom/navipilot/obf/xV;
    if-eqz v2, :state_done
    invoke-virtual {v2}, Ljava/lang/Enum;->name()Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    :state_done
    # Arbitrary reason text may contain route text; retain presence only.
    const-string v1, "reason_present"
    iget-object v2, p1, Lcom/navipilot/obf/wV;->e:Ljava/lang/String;
    const/4 v3, 0x0
    if-eqz v2, :reason_done
    invoke-virtual {v2}, Ljava/lang/String;->isEmpty()Z
    move-result v3
    xor-int/lit8 v3, v3, 0x1
    :reason_done
    invoke-virtual {v0, v1, v3}, Lorg/json/JSONObject;->put(Ljava/lang/String;Z)Lorg/json/JSONObject;
    invoke-static {v0}, Lcom/navipilot/obf/WideLaneLive;->nativePre(Lorg/json/JSONObject;)V
    invoke-static {}, Lcom/navipilot/obf/WideBridgeLog;->recording()Z
    move-result v1
    if-eqz v1, :done
    const-string v1, "amap_native_smart_speed"
    invoke-static {v1, v0}, Lcom/navipilot/obf/WideBridgeLog;->event(Ljava/lang/String;Ljava/lang/Object;)V
    :try_end
    .catch Ljava/lang/Exception; {:try_start .. :try_end} :caught
    .catch Ljava/lang/LinkageError; {:try_start .. :try_end} :caught
    :done
    return-void
    :caught
    move-exception v0
    return-void
.end method
