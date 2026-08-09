package com.example.pfe.service;

import com.example.pfe.entity.Group;
import com.example.pfe.repository.GroupRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GroupServiceImpl implements GroupService {

    @Autowired
    private GroupRepository groupRepository;

    @Override
    @Transactional
    public List<Group> getGroupsByUserId(Integer userId) {
        return groupRepository.findUserGroupsNative(userId);
    }}